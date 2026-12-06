// ---- PixiJS 렌더러 ----
// 원래 Canvas 2D draw()와 같은 순서·모양으로 그린다.
//  - 유닛·파티클·얼룩·물방울·투사체: 아틀라스 하나 + ParticleContainer (레이어당 드로우 콜 1번)
//  - 파티클 객체는 풀에서 재사용, 그리기 루프에서 배열을 새로 만들지 않는다
//  - 유닛 y정렬은 y 버킷(4px 단위)으로 O(n)
//  - 글자: Pixi Text를 재사용(내용이 바뀔 때만 다시 래스터), 콤보·가챠·알림·토스트·거점·배경은 원래 Canvas 코드로 그린 캔버스 스프라이트
//  - 유닛이 아주 많으면 LOD: 눈동자를 눈과 합친 텍스처로(700+), 그림자 생략(1400+)
import { Application, Container, Sprite, Graphics, Text, ParticleContainer, Particle, Texture } from 'pixi.js';
import { W, CX, CY, ARENA, GAME, COL, DARK, LIGHT, TY, GACHA, RAR, RARC, EMO, EMO_T, PING_T } from '../config.js';
import { G, nm } from '../state.js';
import { buildAtlas, RINGS, WING_FRAMES } from './atlas.js';
import { CanvasSprite } from './canvasSprite.js';
import { drawSlimeCanvas, unitR } from './slimeArt.js';
import { col, hue62, hue60a } from './color.js';

const TAU = Math.PI * 2;

export async function createRenderer(cv, opts = {}) {
  let HQ = opts.quality !== 'lo'; // 고화질: 음영·부드러운 그림자·충격파·바닥 질감·먼지·부드러운 흔들림 / 저화질: 원래 모양 + 내부 해상도 1배
  const dpr0 = () => Math.min(devicePixelRatio || 1, 2);
  const app = new Application();
  await app.init({ canvas: cv, width: 300, height: 300, resolution: dpr0(), autoDensity: true, background: '#120f0c', antialias: true, autoStart: false, sharedTicker: false, preference: 'webgl', powerPreference: 'high-performance' }); // 휴대폰은 GPU가 하나라 영향 없음 · 노트북은 외장 GPU로 끊김 방지
  app.ticker && app.ticker.stop();
  const renderer = app.renderer;
  const { tex } = buildAtlas();
  // 사각형용 텍스처: 가장자리 번짐이 없도록 프레임 안쪽만 쓰고, 기준점을 따로 둔다
  const inner = (t, ax, ay) => { const f = t.frame.clone(); f.x += 1; f.y += 1; f.width -= 2; f.height -= 2; const n = new Texture({ source: t.source, frame: f }); n.ax = ax; n.ay = ay; return n };
  const PIX0 = inner(tex.pixel, 0, 0), PIXB = inner(tex.pixel, .5, 1), BEAM = inner(tex.beam, .5, 1);
  for (const k in tex) { tex[k].ax = .5; tex[k].ay = .5 }

  // 종류별 텍스처 묶음
  const TI = {};
  for (const T of Object.keys(TY).concat('gold')) {
    if (!tex[`${T}:body:0`]) continue;
    const nf = tex[`${T}:body:1`] ? WING_FRAMES : 1;
    TI[T] = {
      rc: unitR(T) * 1.35, sp: !!(TY[T] && TY[T].sp), nf,
      body: Array.from({ length: nf }, (_, f) => tex[`${T}:body:${f}`]),
      detail: [tex[`${T}:detail:0`], tex[`${T}:detail:1`] || tex[`${T}:detail:0`]],
      shade: tex[`${T}:shade`], pupilsG: tex[`${T}:pupilsG`],
      team: tex[`${T}:team`], slow: tex[`${T}:slow`], eyes: tex[`${T}:eyes`], pupils: tex[`${T}:pupils`], eyesLod: tex[`${T}:eyesLod`], spring: tex[`${T}:spring`],
    };
  }
  const COLc = COL.map(col), LIGHTc = LIGHT.map(col);
  const WHITE = col('#fff'), BLACK = col('#000'), PINK = col('#ff006e'), GOLDA = col('#ffd700');
  const BHc = col('#1b1030'), BOMBc = col('#3a3a46');
  const GLOW = { hero: col('rgba(255,209,102,.45)'), blackhole: col('rgba(140,80,255,.45)'), dragon: col('rgba(255,120,30,.35)'), bolt: col('rgba(255,240,100,.3)') };
  const PRG = col('rgba(182,255,92,.3)'), PRC = col('#e6ffc4');

  // ---- 장면 구성 ----
  const world = new Container();
  app.stage.addChild(world);
  const bg = new CanvasSprite(W + 60, W + 60, 0, 0); bg.sprite.position.set(-30, -30); world.addChild(bg.sprite);
  const fev = new CanvasSprite(W, W, 0, 0); fev.sprite.blendMode = 'add'; world.addChild(fev.sprite);

  const DYN = { vertex: true, position: true, rotation: true, uvs: true, color: true };
  const mkLayer = blend => { const pc = new ParticleContainer({ texture: tex.circle, dynamicProperties: DYN }); if (blend) pc.blendMode = blend; world.addChild(pc); return { pc, pool: [], n: 0 } };
  const LS = mkLayer(); // 얼룩
  const shrC = new Container(); world.addChild(shrC);
  const shr = [0, 1, 2].map(() => { const g = new Sprite(tex.circle); g.anchor.set(.5); g.blendMode = 'add'; const c = new CanvasSprite(140, 140); shrC.addChild(g, c.sprite); return { g, c } });
  const leadG = new Graphics(); world.addChild(leadG);
  const txtC = new Container(); world.addChild(txtC);
  const dynG = new Graphics(); world.addChild(dynG);
  const LG = mkLayer('add'); // 유닛 후광
  const LU = mkLayer(); // 유닛
  const LH = mkLayer(); // 체력 막대
  const LP = mkLayer('add'); // 투사체
  const LD = mkLayer(); // 물방울
  const LA = mkLayer('add'); // 가산 파티클 · 빛기둥
  const boltG = new Graphics(); boltG.blendMode = 'add'; world.addChild(boltG);
  const LN = mkLayer(); // 고리 · 섬광 · 꽃가루 · 일반 파티클
  const flC = new Container(); world.addChild(flC);
  const pingG = new Graphics(); world.addChild(pingG); // 핑 고리
  const emoC = new Container(); world.addChild(emoC); // 핑 표식 · 이모티콘 말풍선
  const combo = new CanvasSprite(620, 160); world.addChild(combo.sprite);
  const hudG = new Graphics(); world.addChild(hudG);
  const gachaRays = new Graphics(); gachaRays.blendMode = 'add'; world.addChild(gachaRays);
  const gachaC = new Container(); world.addChild(gachaC);
  const gPanel = new CanvasSprite(490, 134); const gSlime = new CanvasSprite(240, 240); gSlime.sprite.position.set(-170, 12);
  gachaC.addChild(gPanel.sprite, gSlime.sprite);
  const feed = [0, 1, 2, 3].map(() => { const c = new CanvasSprite(W, 60, 0, .5); world.addChild(c.sprite); return c });
  const toast = new CanvasSprite(W, 110); world.addChild(toast.sprite);
  const rushG = new Graphics(); rushG.circle(CX, CY, ARENA - 10).stroke({ width: 24, color: 0xe63946 }); world.addChild(rushG);
  const CSPR = [bg, fev, combo, gPanel, gSlime, toast, ...feed, ...shr.map(s => s.c)];

  // ---- 글자 (재사용) ----
  const TEXTS = [];
  const mkText = (style, parent) => { const t = new Text({ text: '', style }); t.anchor.set(.5); (parent || txtC).addChild(t); TEXTS.push(t); return t };
  const setT = (t, s) => { s = String(s); if (t.text !== s) t.text = s };
  const nests = [0, 1, 2, 3, 4, 5].map(() => ({
    prod: mkText({ fontFamily: 'Black Han Sans', fontSize: 15, fill: '#fff' }),
    kills: mkText({ fontFamily: 'Noto Sans KR', fontWeight: 'bold', fontSize: 20, fill: '#fff' }),
    name: mkText({ fontFamily: 'Noto Sans KR', fontWeight: 'bold', fontSize: 15, fill: '#fff', stroke: { color: '#000', width: 4 } }),
    bounty: mkText({ fontFamily: 'Black Han Sans', fontSize: 14, fill: '#ff6b75', stroke: { color: '#000', width: 4 } }),
  }));
  const flagT = [0, 1].map(i => { const t = mkText({ fontFamily: 'Noto Sans KR', fontWeight: 'bold', fontSize: 12, fill: '#fff' }); t.text = i ? 'B' : 'A'; return t });
  const flPool = [];
  // 이모티콘 말풍선 · 핑 표식: 플레이어 번호별로 하나씩 미리 만들어 재사용
  const EMOF = { fontFamily: '"Segoe UI Emoji", "Apple Color Emoji", "Noto Color Emoji", sans-serif', fontSize: 44 };
  const pins = [0, 1, 2, 3, 4, 5].map(() => { const t = mkText({ ...EMOF, fontSize: 46 }, emoC); t.text = '📍'; t.anchor.set(.5, .92); t.visible = false; return t });
  const bubs = [0, 1, 2, 3, 4, 5].map(i => {
    const c = new Container(), g = new Graphics();
    g.roundRect(-40, -37, 80, 67, 22).fill({ color: 0xfffaf0, alpha: .96 }).stroke({ width: 4, color: COLc[i].rgb });
    g.poly([-11, 30, 11, 30, 0, 45]).fill({ color: 0xfffaf0, alpha: .96 });
    c.addChild(g); emoC.addChild(c); c.visible = false;
    const t = mkText(EMOF, c); t.position.set(0, -4);
    return { c, t, k: -1 };
  });

  let res = 1, sizePx = 300;
  function resize(s) {
    sizePx = s;
    const dpr = HQ ? dpr0() : Math.min(dpr0(), 1.25);
    renderer.resize(s, s, dpr);
    world.scale.set(s / W);
    res = Math.max(.25, s / W * dpr0()); // 글자·캔버스 스프라이트는 저화질에서도 선명하게
    for (const t of TEXTS) t.resolution = res;
    for (const t of flPool) t.resolution = res;
    for (const c of CSPR) c.setRes(res);
    bgKey = null;
  }
  const refreshFonts = () => { for (const t of TEXTS.concat(flPool)) t.style.update(); for (const c of CSPR) c.key = null; bgKey = null };
  try { document.fonts && document.fonts.ready.then(refreshFonts); document.fonts && document.fonts.addEventListener('loadingdone', refreshFonts) } catch (e) {}

  // ---- 파티클 넣기 ----
  function put(L, t, x, y, sx, sy, c, a, rot) {
    let p = L.pool[L.n];
    if (!p) { p = new Particle({ texture: t }); L.pool.push(p) }
    L.n++;
    p.texture = t; p.x = x; p.y = y; p.scaleX = sx; p.scaleY = sy; p.anchorX = t.ax; p.anchorY = t.ay; p.rotation = rot || 0;
    p.color = c.bgr + ((a * 255 | 0) << 24);
  }
  function flush(L) {
    const a = L.pc.particleChildren;
    for (let i = 0; i < L.n; i++) a[i] = L.pool[i];
    a.length = L.n;
    L.pc.update();
    L.n = 0;
  }
  const circ = r => r <= 6 ? tex.dot : tex.circle;
  const cr = r => r <= 6 ? r / 4 : r / 32;

  // ---- 배경 (투기장 + 둥지 바닥) ----
  let bgKey = null;
  function paintBg(ctx, FV, hq) {
    ctx.translate(30, 30);
    ctx.fillStyle = '#120f0c'; ctx.fillRect(-30, -30, W + 60, W + 60);
    const g = ctx.createRadialGradient(CX, CY - 80, 40, CX, CY, ARENA);
    g.addColorStop(0, FV ? '#4a2238' : '#3a2e22'); g.addColorStop(1, FV ? '#2a1220' : '#211a13');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(CX, CY, ARENA, 0, 7); ctx.fill();
    ctx.strokeStyle = FV ? '#ff006e' : '#4a3b2b'; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(CX, CY, ARENA, 0, 7); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,230,200,.05)'; ctx.lineWidth = 2;
    for (const r of [120, 370]) { ctx.beginPath(); ctx.arc(CX, CY, r, 0, 7); ctx.stroke() }
    if (hq) paintFloor(ctx, FV);
    for (const p of G.P) {
      ctx.fillStyle = COL[p.id] + '14'; ctx.beginPath(); ctx.arc(p.bx, p.by, 115, 0, 7); ctx.fill();
      ctx.strokeStyle = COL[p.id] + (p.id === G.ME ? '90' : '40'); ctx.setLineDash([6, 8]); ctx.lineWidth = p.id === G.ME ? 3 : 2; ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = DARK[p.id]; ctx.beginPath(); ctx.arc(p.bx, p.by + 4, 26, 0, 7); ctx.fill();
      ctx.fillStyle = COL[p.id]; ctx.beginPath(); ctx.arc(p.bx, p.by, 26, 0, 7); ctx.fill();
    }
  }
  // 고화질 바닥: 시드 고정 모래 알갱이 · 금 · 가장자리 어둡게 (한 번 그려서 텍스처로 재사용)
  function paintFloor(ctx, FV) {
    let sd = 99;
    const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646 };
    ctx.save(); ctx.beginPath(); ctx.arc(CX, CY, ARENA - 3, 0, 7); ctx.clip();
    for (let i = 0; i < 2600; i++) {
      const a = rnd() * TAU, d = Math.sqrt(rnd()) * ARENA, x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d, light = rnd() < .5;
      ctx.fillStyle = light ? (FV ? 'rgba(255,170,210,.06)' : 'rgba(255,225,180,.07)') : 'rgba(0,0,0,.16)';
      ctx.beginPath(); ctx.arc(x, y, .8 + rnd() * 2.6, 0, 7); ctx.fill();
    }
    ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.lineWidth = 1.6; ctx.lineCap = 'round';
    for (let i = 0; i < 22; i++) {
      let a = rnd() * TAU, d = 60 + rnd() * 380, x = CX + Math.cos(a) * d, y = CY + Math.sin(a) * d, h = rnd() * TAU;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) { h += (rnd() - .5) * 1.4; x += Math.cos(h) * (8 + rnd() * 14); y += Math.sin(h) * (8 + rnd() * 14); ctx.lineTo(x, y) }
      ctx.stroke();
    }
    const v = ctx.createRadialGradient(CX, CY, ARENA * .55, CX, CY, ARENA);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, FV ? 'rgba(40,0,20,.5)' : 'rgba(0,0,0,.5)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, W, W);
    ctx.restore();
  }
  let bgP = null;
  function drawBg() {
    const key = (G.FV ? 1 : 0) + '|' + G.ME + '|' + HQ;
    if (key !== bgKey || bgP !== G.P) { bgKey = key; bgP = G.P; bg.redraw(null, ctx => paintBg(ctx, G.FV, HQ)) }
    fev.redraw('f', ctx => { const fg = ctx.createRadialGradient(CX, CY, ARENA * .5, CX, CY, ARENA); fg.addColorStop(0, 'rgba(0,0,0,0)'); fg.addColorStop(1, 'rgba(255,0,110,1)'); ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(CX, CY, ARENA, 0, 7); ctx.fill() });
    fev.sprite.visible = G.FV;
    fev.sprite.alpha = .18 + .12 * Math.sin(G.time * 10);
  }

  // ---- 거점 ----
  function paintShrine(ctx, s) {
    ctx.translate(70, 70);
    const oc = s.own >= 0 ? COL[s.own] : '#6b5c4a';
    ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.arc(0, 0, 60, 0, 7); ctx.fill();
    ctx.strokeStyle = oc; ctx.lineWidth = s.own >= 0 ? 4 : 2; ctx.setLineDash(s.own >= 0 ? [] : [5, 6]); ctx.beginPath(); ctx.arc(0, 0, 60, 0, 7); ctx.stroke(); ctx.setLineDash([]);
    if (s.prog > 0 && s.cap >= 0) { ctx.strokeStyle = COL[s.cap]; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(0, 0, 60, -Math.PI / 2, -Math.PI / 2 + s.prog * Math.PI * 2); ctx.stroke() }
    ctx.fillStyle = s.own >= 0 ? DARK[s.own] : '#3a2e22'; ctx.beginPath(); ctx.arc(0, 3, 20, 0, 7); ctx.fill();
    ctx.fillStyle = oc; ctx.beginPath(); ctx.arc(0, 0, 20, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3;
    if (s.k === 'spawn') { for (const [ox, oy] of [[-6, 3], [6, 3], [0, -6]]) { ctx.beginPath(); ctx.ellipse(ox, oy, 5, 6.5, 0, 0, 7); ctx.fill() } }
    else if (s.k === 'war') { ctx.beginPath(); ctx.moveTo(-9, -9); ctx.lineTo(9, 9); ctx.moveTo(9, -9); ctx.lineTo(-9, 9); ctx.stroke() }
    else { ctx.beginPath(); ctx.moveTo(0, -11); ctx.quadraticCurveTo(10, 2, 0, 9); ctx.quadraticCurveTo(-10, 2, 0, -11); ctx.fill() }
    ctx.font = 'bold 16px "Noto Sans KR"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = 'rgba(255,255,255,.75)'; ctx.fillText(s.n, 0, 38);
  }
  function drawShrines() {
    for (let i = 0; i < 3; i++) {
      const s = G.S[i], o = shr[i];
      if (!s) { o.g.visible = o.c.sprite.visible = false; continue }
      o.c.sprite.visible = true; o.c.sprite.position.set(s.x, s.y);
      o.c.redraw(s.own + '|' + s.cap + '|' + Math.round(s.prog * 200), ctx => paintShrine(ctx, s));
      o.g.visible = s.own >= 0;
      if (s.own >= 0) { o.g.position.set(s.x, s.y); o.g.scale.set(60 / 32); o.g.tint = COLc[s.own].rgb; o.g.alpha = .18 + .1 * Math.sin(G.time * 4) }
    }
  }

  // ---- 둥지 글자 · 현상금 ----
  function drawNests() {
    leadG.clear();
    const P = G.P, time = G.time;
    for (let i = 0; i < 6; i++) {
      const p = P[i], o = nests[i];
      if (!p) { o.prod.visible = o.kills.visible = o.name.visible = o.bounty.visible = false; continue }
      o.prod.visible = o.kills.visible = true;
      setT(o.prod, TY[p.prod].n); o.prod.position.set(p.bx, p.by + 1);
      setT(o.kills, p.kills); o.kills.position.set(p.bx - p.dx * 48, p.by - p.dy * 48);
      const showName = G.MODE !== 'solo' || p.id === G.ME;
      o.name.visible = showName;
      if (showName) {
        setT(o.name, p.id === G.ME ? '나' : p.human ? p.nick : 'AI');
        const f = p.human ? '#fff' : 'rgba(255,255,255,.55)';
        if (o.name._fill !== f) { o.name._fill = f; o.name.style.fill = f }
        o.name.position.set(p.bx - p.dx * 48, p.by - p.dy * 48 + 20);
      }
      const ld = p.id === G.leader;
      o.bounty.visible = ld;
      if (ld) {
        leadG.circle(p.bx, p.by, 34 + 3 * Math.sin(time * 6)).stroke({ width: 3, color: 0xe63946, alpha: .5 + .4 * Math.sin(time * 6) });
        const y = p.by - 44, x = p.bx;
        leadG.poly([x - 14, y, x - 16, y - 14, x - 7, y - 7, x, y - 17, x + 7, y - 7, x + 16, y - 14, x + 14, y]).fill(0xffd166).stroke({ width: 1.5, color: 0x7a5a00 });
        setT(o.bounty, '현상금'); o.bounty.position.set(x, y - 26);
      }
    }
  }

  // ---- 탄 · 깃발 · 파문 ----
  function drawDyn() {
    dynG.clear();
    for (const s of G.SH) dynG.moveTo(s.x1, s.y1).lineTo(s.x2, s.y2).stroke({ width: 3, color: col(s.c).rgb, alpha: Math.max(0, Math.min(1, s.l / .12)) });
    const me = G.P[G.ME];
    flagT[0].visible = flagT[1].visible = !!me;
    if (me) {
      const c = COLc[G.ME].rgb;
      me.R.forEach((r, i) => {
        const a = G.sel === 'all' || +G.sel === i ? 1 : .45;
        dynG.moveTo(r.x, r.y).lineTo(r.x, r.y - 32).stroke({ width: 3, color: c, alpha: a });
        dynG.poly([r.x, r.y - 32, r.x + 24, r.y - 25, r.x, r.y - 17]).fill({ color: c, alpha: a });
        flagT[i].position.set(r.x + 9, r.y - 24); flagT[i].alpha = a;
      });
      if (G.ripple) dynG.circle(G.ripple.x, G.ripple.y, Math.max(0, 50 - G.ripple.l * 80)).stroke({ width: 3, color: c, alpha: G.ripple.l / .5 });
    }
  }

  // ---- 유닛 ----
  const NB = 260, buckets = Array.from({ length: NB }, () => []), late = [];
  function drawUnit(u, time, FV, LOD1, LOD2) {
    const T = u.ty, A = TI[T];
    if (!A) return;
    const bh = T === 'blackhole', gh = T === 'ghost', rb = T === 'rainbow';
    let r = u.r * 1.35;
    const meFV = u.p === G.ME && FV;
    if (meFV) r *= 1.15;
    const sc = r / A.rc, x = u.x, y = u.y;
    const b = gh ? 0 : Math.sin(u.wob + time * 5), sx = 1 + .14 * b, sy = 1 - .14 * b;
    const hop = gh ? r * (.35 + .18 * Math.sin(time * 3 + u.x * .1)) : Math.abs(Math.sin(u.wob * .5)) * r * .35;
    const hue = rb ? (time * 140 + u.x) % 360 : 0;
    if (u.gold) { const s = (r * 2.2 + Math.sin(time * 8) * 3) / 32; put(LU, tex.circle, x, y, s, s, GOLDA, .25) }
    if (u.hero || bh || T === 'dragon' || T === 'bolt') {
      const gc = rb ? hue60a(hue) : GLOW[T] || GLOW.hero, s = r * 2.4 * (1 + .065 * Math.sin(time * 6)) / 32;
      put(LG, tex.glow, x, y, s, s, gc, gc.a);
    }
    if (meFV) { const s = r * 1.7 / 32; put(LU, tex.circle, x, y, s, s, PINK, .22) }
    if (!LOD2) { if (HQ) put(LU, tex.shadowSoft, x, y + r * .62, r * 1.2 * sx / 32, r * .4 / 32, BLACK, .5); else put(LU, tex.circle, x, y + r * .62, r * .95 * sx / 32, r * .28 / 32, BLACK, .3) }
    if (A.sp) put(LU, A.spring, x, y + r * .62, sc, sc, COLc[u.p] || WHITE, .85);
    if (bh) { const rot = time * 1.5; put(LU, tex['bh:rings'], x, y, sc, sc, WHITE, 1, rot); put(LU, tex['bh:ring1'], x, y, sc, sc, COLc[u.p] || WHITE, 1, rot) }
    const q = u.pop > 0 ? 1 - u.pop / .32 : 1, ps = q < .65 ? .3 + q / .65 * .9 : 1.2 - (q - .65) / .35 * .2;
    const kx = sc * sx * ps, ky = sc * sy * ps, by = y - hop;
    let f = 0;
    if (A.nf > 1) { const ph = gh ? time * 8 : time * 14 + u.x; f = Math.floor((((ph / TAU) % 1) + 1) % 1 * A.nf) % A.nf }
    const tint = u.hit > 0 ? WHITE : rb ? hue62(hue) : T === 'heal' ? LIGHTc[u.p] : bh ? BHc : T === 'bomb' ? BOMBc : COLc[u.p] || WHITE;
    put(LU, A.body[f], x, by, kx, ky, tint, 1);
    if (HQ && !LOD1) put(LU, A.shade, x, by, kx, ky, WHITE, 1);
    if (A.team) put(LU, A.team, x, by, kx, ky, COLc[u.p] || WHITE, 1);
    if (u.sl > 0) put(LU, A.slow, x, by, kx, ky, WHITE, 1);
    const df = T === 'bomb' ? (Math.sin(time * 30) > 0 ? 0 : 1) : bh ? (Math.sin(time * 5) > 0 ? 0 : 1) : 0;
    put(LU, A.detail[df], x, by, kx, ky, WHITE, 1);
    const ex = u.fx * r * .16 * sx * ps, ey = u.fy * r * .1 * sy * ps;
    if (LOD1) put(LU, A.eyesLod, x + ex, by + ey, kx, ky, WHITE, 1);
    else {
      put(LU, A.eyes, x + ex, by + ey, kx, ky, WHITE, 1);
      if (!bh && !gh) put(LU, HQ ? A.pupilsG : A.pupils, x + ex * 1.6, by + ey * 1.6, kx, ky, WHITE, 1);
    }
    if (u.hero || u.gold || bh || T === 'dragon') {
      const hx = x - 16, hy = y - u.r * 1.9 - 10;
      put(LH, PIX0, hx, hy, 32 / 3, 4 / 3, BLACK, .67);
      put(LH, PIX0, hx, hy, 32 * Math.max(0, u.hp / u.max) / 3, 4 / 3, COLc[u.p] || WHITE, 1);
    }
  }
  function drawUnits() {
    const U = G.U, time = G.time, FV = G.FV, n = U.length, LOD1 = n > (HQ ? 700 : 300), LOD2 = n > (HQ ? 1400 : 700);
    for (let i = 0; i < NB; i++) buckets[i].length = 0;
    late.length = 0;
    for (let i = 0; i < n; i++) {
      const u = U[i];
      if (u.hero || u.gold) { late.push(u); continue }
      let k = (u.y / 4) | 0; if (k < 0) k = 0; else if (k >= NB) k = NB - 1;
      buckets[k].push(u);
    }
    for (let i = 0; i < NB; i++) { const B = buckets[i]; for (let j = 0; j < B.length; j++) drawUnit(B[j], time, FV, LOD1, LOD2) }
    for (let i = 0; i < late.length; i++) drawUnit(late[i], time, FV, LOD1, LOD2);
  }

  // ---- 이펙트 ----
  function drawFx() {
    const FX = G.FX;
    for (let i = 0; i < FX.length; i++) {
      const f = FX[i];
      if (f.stain) { const c = col(f.c); put(LS, tex.circle, f.x, f.y, f.r * 1.2 / 32, f.r * .8 / 32, c, Math.min(1, f.l / 2) * .35) }
    }
    for (const q of G.PR) { put(LP, tex.circle, q.x, q.y, 8 / 32, 8 / 32, PRG, PRG.a); put(LP, tex.dot, q.x, q.y, 3.2 / 4, 3.2 / 4, PRC, 1) }
    boltG.clear();
    for (let i = 0; i < FX.length; i++) {
      const f = FX[i];
      if (f.drop) { const s = cr(f.r * .8); put(LD, circ(f.r * .8), f.x, f.y, s, s, BLACK, .25); const s2 = cr(f.r); put(LD, circ(f.r), f.x, f.y - f.z, s2, s2, col(f.c), 1); continue }
      if (f.bolt) {
        const a = Math.min(1, f.l / .12);
        for (const [w, c, al] of HQ ? BOLTW_HQ : BOLTW) {
          for (let k = 0; k < f.pts.length; k++) {
            const [x, y] = f.pts[k];
            if (!k) { boltG.moveTo(x, y); continue }
            const [px, py] = f.pts[k - 1];
            for (let j = 1; j <= 3; j++) { const t = j / 4; boltG.lineTo(px + (x - px) * t + (Math.random() - .5) * 14, py + (y - py) * t + (Math.random() - .5) * 14) }
            boltG.lineTo(x, y);
          }
          boltG.stroke({ width: w, color: c, alpha: a * al });
        }
      }
      else if (f.beam) {
        const a = Math.min(1, f.l / .5), w = f.w * (.4 + a * .6);
        put(LA, BEAM, f.x, f.y, w / 7, 420 / 63, col(f.c), a * .55);
        put(LA, PIXB, f.x, f.y, w * .24 / 3, 420 / 3, WHITE, a * .8);
      }
      else if (f.add && !f.flash) {
        const a = Math.max(0, Math.min(1, f.l / .3)), c = col(f.c);
        const k = HQ ? .55 + .45 * a : 1;
        if (f.star) { const s = f.r * 1.8 / 16 * k; put(LA, tex.star, f.x, f.y, s, s, c, a * c.a, HQ ? f.x * .05 : 0) }
        else { const s = cr(f.r * k); put(LA, circ(f.r * k), f.x, f.y, s, s, c, a * c.a) }
      }
      else if (!f.stain) {
        const a = Math.max(0, Math.min(1, f.l / .5)), c = col(f.c);
        if (f.ring) {
          const R = Math.max(0, f.r * (1.2 - f.l * 2));
          let B = RINGS[RINGS.length - 1];
          for (let k = 0; k < RINGS.length; k++) if (RINGS[k] >= R) { B = RINGS[k]; break }
          put(LN, tex['ring' + B], f.x, f.y, R / B, R / B, c, a * c.a);
          if (HQ && f.r >= 25) { const s = R * 1.12 / 63; put(LA, tex.softRing, f.x, f.y, s, s, c, a * .55 * c.a) }
        }
        else if (f.flash) { const R = Math.max(0, f.r * (1.4 - f.l)), s = cr(R); put(LN, circ(R), f.x, f.y, s, s, c, Math.min(1, f.l * 3) * c.a) }
        else if (f.conf) put(LN, PIX0, f.x, f.y, f.r / 3, f.r * 1.6 / 3, c, a);
        else { const s = cr(f.r); put(LN, circ(f.r), f.x, f.y, s, s, c, a * c.a) }
      }
    }
  }
  const BOLTW = [[7, 0xfff36b, .35], [2.5, 0xfffbe0, 1]], BOLTW_HQ = [[18, 0xfff36b, .12], [7, 0xfff36b, .35], [2.5, 0xfffbe0, 1]];

  // ---- 떠오르는 글자 ----
  function drawFl() {
    const FL = G.FL;
    for (let i = 0; i < FL.length; i++) {
      const f = FL[i];
      let t = flPool[i];
      if (!t) { t = new Text({ text: '', style: { fontFamily: 'Black Han Sans', fontSize: 18, fill: '#fff', stroke: { color: '#000', width: 4 } } }); t.anchor.set(.5); t.resolution = res; flC.addChild(t); flPool.push(t) }
      t.visible = true;
      setT(t, f.t);
      if (t._fill !== f.c) { t._fill = f.c; t.style.fill = f.c }
      if (t._fs !== f.s) { t._fs = f.s; t.style.fontSize = f.s }
      const bs = 1 + Math.max(0, f.l - .62) * 3.5;
      t.scale.set(bs); t.position.set(f.x, f.y); t.alpha = Math.min(1, f.l * 2);
    }
    for (let i = FL.length; i < flPool.length; i++) flPool[i].visible = false;
  }

  // ---- 이모티콘 말풍선 (둥지 위) · 핑 (고리 + 표식) ----
  function drawEmo() {
    pingG.clear();
    for (let i = 0; i < 6; i++) {
      const q = G.PING[i], pin = pins[i];
      pin.visible = !!q;
      if (q) {
        const e = PING_T - q.l, a = Math.min(1, q.l / .4), c = COLc[i].rgb;
        for (let j = 0; j < 2; j++) { const ph = (e * 1.4 + j * .5) % 1; pingG.circle(q.x, q.y, 8 + ph * 58).stroke({ width: 4, color: c, alpha: (1 - ph) * a }) }
        pingG.ellipse(q.x, q.y, 13, 6).fill({ color: c, alpha: .7 * a });
        const s = e < .15 ? .4 + e / .15 * .9 : e < .25 ? 1.3 - (e - .15) / .1 * .3 : 1;
        pin.position.set(q.x, q.y - Math.abs(Math.sin(e * 5)) * 6 * Math.max(0, 1 - e)); pin.scale.set(s); pin.alpha = a;
      }
      const m = G.EMO[i], b = bubs[i], p = G.P[i];
      b.c.visible = !!(m && p);
      if (!b.c.visible) continue;
      if (b.k !== m.k) { b.k = m.k; b.t.text = EMO[m.k] }
      const e = EMO_T - m.l, s = e < .12 ? .2 + e / .12 * 1.05 : e < .22 ? 1.25 - (e - .12) / .1 * .25 : 1;
      b.c.position.set(p.bx, Math.max(44, p.by - 88) + Math.sin(e * 6) * 2); b.c.scale.set(s); b.c.alpha = Math.min(1, m.l / .3);
    }
  }

  // ---- 콤보 ----
  function drawCombo() {
    hudG.clear();
    const me = G.P[G.ME], c = me ? me.combo : 0, comboT = me ? me.comboT : 0, time = G.time;
    combo.sprite.visible = c >= 3;
    if (c < 3) return;
    const s = Math.min(90, 38 + c * .9), pulse = 1 + Math.max(0, comboT - 1.5) * .8, jit = Math.min(6, c / 10);
    const cf = G.FV ? '#ff7ab6' : c >= 20 ? '#ff5d3a' : '#fff';
    combo.redraw(c >= 50 ? null : c + '|' + cf, ctx => {
      ctx.translate(310, 80); ctx.font = s + 'px "Black Han Sans"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 7; ctx.strokeStyle = '#000';
      ctx.strokeText(c + ' 콤보', 0, 0);
      let fill = cf;
      if (c >= 50) { fill = ctx.createLinearGradient(-150, 0, 150, 0); for (let i = 0; i < 5; i++) fill.addColorStop(i / 4, `hsl(${(time * 300 + i * 70) % 360},95%,62%)`) }
      ctx.fillStyle = fill; ctx.fillText(c + ' 콤보', 0, 0);
    });
    combo.sprite.position.set(CX + (Math.random() - .5) * jit, 175 + (Math.random() - .5) * jit);
    combo.sprite.scale.set(pulse);
    hudG.rect(CX - 60, 175 + s * .55, 120 * Math.max(0, comboT / 1.8), 5).fill({ color: 0xffffff, alpha: .5 });
  }

  // ---- 가챠 패널 ----
  function drawGacha() {
    const gacha = G.gacha, time = G.time;
    gachaRays.clear();
    gachaC.visible = !!gacha;
    if (!gacha) return;
    const g = gacha.rev ? gacha.g : GACHA[gacha.i % GACHA.length], rar = g.r, pop = gacha.rev ? 1 + Math.max(0, gacha.rev - 1.5) * 1.5 : 1;
    if (gacha.rev && rar > 0) {
      const n = rar === 3 ? 14 : rar === 2 ? 10 : 8, rot = time * (rar === 3 ? 1.2 : rar === 2 ? .9 : .6), a = Math.min(1, gacha.rev) * .35;
      for (let i = 0; i < n; i++) {
        const c = rar === 3 ? col(`hsl(${(i * 360 / n + time * 120) % 360 | 0},90%,60%)`).rgb : rar === 2 ? 0xc77dff : 0x7ab8ff;
        const a0 = rot + i / n * TAU, a1 = rot + (i + .45) / n * TAU;
        gachaRays.moveTo(CX, CY - 70).arc(CX, CY - 70, 420, a0, a1).closePath().fill({ color: c, alpha: a });
      }
    }
    gachaC.position.set(CX, CY - 70); gachaC.scale.set(pop); gachaC.alpha = gacha.rev ? Math.min(1, gacha.rev * 2) : 1;
    const legend = RARC[rar] === 'rainbow';
    gPanel.redraw(gacha.rev && legend ? null : (gacha.rev ? 1 : 0) + '|' + g.n, ctx => {
      ctx.translate(245, 67);
      ctx.fillStyle = 'rgba(10,8,6,.82)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(-240, -62, 480, 124, 18) : ctx.rect(-240, -62, 480, 124); ctx.fill();
      let c = RARC[rar];
      if (c === 'rainbow') { const gr = ctx.createLinearGradient(-200, 0, 200, 0); for (let i = 0; i < 6; i++) gr.addColorStop(i / 5, `hsl(${(time * 200 + i * 60) % 360},90%,62%)`); c = gr }
      ctx.strokeStyle = gacha.rev ? c : '#4a3d30'; ctx.lineWidth = 4; ctx.stroke();
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.font = '22px "Black Han Sans"'; ctx.fillStyle = gacha.rev ? c : '#a89a88'; ctx.fillText(gacha.rev ? RAR[rar] : '소환 중...', 50, -30);
      ctx.font = '40px "Black Han Sans"'; ctx.lineWidth = 6; ctx.strokeStyle = '#000'; ctx.strokeText(g.n, 50, 16); ctx.fillStyle = c; ctx.fillText(g.n, 50, 16);
    });
    gSlime.redraw(null, ctx => {
      ctx.translate(120, 120);
      drawSlimeCanvas(ctx, { fake: 1, p: Math.max(0, G.ME), ty: g.t, x: 0, y: 0, r: (g.t === 'rainbow' ? 15 : TY[g.t].r) * (g.t === 'blackhole' || g.t === 'rainbow' ? 1.9 : 2.4), fx: 1, fy: .4, wob: time * 6, hit: 0, sl: 0, pop: 0, hero: g.t === 'rainbow', hp: 1, max: 1 }, time);
    });
  }

  // ---- 소환 알림 줄 (화면 위쪽, 회전과 무관하게 화면 기준) ----
  function drawFeed() {
    const FEED = G.FEED, time = G.time;
    for (let i = 0; i < 4; i++) {
      const f = FEED[i], c = feed[i];
      c.sprite.visible = !!f;
      if (!f) continue;
      const tot = f.r === 3 ? 4.5 : 3.2, a = Math.min(1, f.l * 2, tot - f.l < .15 ? (tot - f.l) / .15 : 1);
      const who = nm(f.id), rt = RAR[f.r].replace(/★/g, '').trim(), txt = ' ' + rt + ' ' + f.n;
      c.sprite.position.set(0, 52 + i * 62); c.sprite.alpha = a;
      c.redraw(f.r === 3 ? null : who + '|' + txt + '|' + f.id, ctx => {
        const y = 30;
        ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        ctx.font = 'bold 34px "Noto Sans KR"'; const w1 = ctx.measureText(who).width; ctx.font = '34px "Black Han Sans"'; const w2 = ctx.measureText(txt).width;
        const w = w1 + w2 + 80, x = CX - w / 2;
        ctx.globalAlpha = .9; ctx.fillStyle = 'rgba(10,8,6,.85)'; ctx.beginPath(); ctx.roundRect ? ctx.roundRect(x, y - 27, w, 54, 27) : ctx.rect(x, y - 27, w, 54); ctx.fill();
        let rc = RARC[f.r];
        if (rc === 'rainbow') { rc = ctx.createLinearGradient(x, 0, x + w, 0); for (let j = 0; j < 6; j++) rc.addColorStop(j / 5, `hsl(${(time * 200 + j * 60) % 360},90%,62%)`) }
        ctx.strokeStyle = rc; ctx.lineWidth = 4; ctx.stroke(); ctx.globalAlpha = 1;
        ctx.fillStyle = COL[f.id]; ctx.beginPath(); ctx.arc(x + 30, y, 11, 0, 7); ctx.fill();
        ctx.font = 'bold 34px "Noto Sans KR"'; ctx.fillStyle = '#fff'; ctx.fillText(who, x + 52, y + 1);
        ctx.font = '34px "Black Han Sans"'; ctx.fillStyle = rc; ctx.fillText(txt, x + 52 + w1, y + 1);
      });
    }
  }

  // ---- 토스트 ----
  function drawToast() {
    toast.sprite.visible = G.toastT > 0;
    if (G.toastT <= 0) return;
    const k = Math.min(1, G.toastT * 2), sc = 1 + Math.max(0, G.toastT - 1.1) * 2;
    toast.redraw(G.toast + '|' + G.toastC, ctx => {
      ctx.translate(W / 2, 55); ctx.font = '58px "Black Han Sans"'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 8; ctx.strokeStyle = '#000';
      ctx.strokeText(G.toast, 0, 0); ctx.fillStyle = G.toastC; ctx.fillText(G.toast, 0, 0);
    });
    toast.sprite.position.set(CX, CY + 30); toast.sprite.scale.set(sc); toast.sprite.alpha = k;
  }

  // 고화질: 떠다니는 먼지 (그리기 전용, 시뮬레이션 상태와 무관)
  const DUST = [];
  for (let i = 0; i < 46; i++) DUST.push({ a: Math.random() * TAU, d: Math.sqrt(Math.random()) * ARENA * .95, s: .6 + Math.random() * 1.4, v: (Math.random() - .5) * .05, ph: Math.random() * TAU });
  const DUSTC = col('#ffe6c8'), DUSTF = col('#ff7ab6');
  function drawDust() {
    if (!HQ) return;
    const t = performance.now() / 1000;
    for (const m of DUST) {
      const a = m.a + t * m.v, x = CX + Math.cos(a) * m.d, y = CY + Math.sin(a) * m.d - ((t * 6 * m.s + m.ph * 20) % 30), al = .12 + .1 * Math.sin(t * 1.3 + m.ph);
      const s = m.s * 1.6 / 4; put(LA, tex.dot, x, y, s, s, G.FV ? DUSTF : DUSTC, al);
    }
  }
  // 고화질 흔들림: 매 프레임 무작위로 튀는 대신 목표점을 부드럽게 따라간다
  let shx = 0, shy = 0;
  function draw() {
    const sh = G.shake, s = sizePx / W;
    let sx = (Math.random() - .5) * sh, sy = (Math.random() - .5) * sh;
    if (HQ) { shx += (sx * 1.3 - shx) * .55; shy += (sy * 1.3 - shy) * .55; sx = shx; sy = shy }
    world.position.set(sx * s, sy * s);
    drawDust();
    drawBg();
    drawShrines();
    drawNests();
    drawDyn();
    drawUnits();
    drawFx();
    flush(LS); flush(LG); flush(LU); flush(LH); flush(LP); flush(LD); flush(LA); flush(LN);
    drawFl();
    drawEmo();
    drawCombo();
    drawGacha();
    drawFeed();
    drawToast();
    rushG.visible = G.running && GAME - G.time <= 30;
    if (rushG.visible) rushG.alpha = .25 + .2 * Math.sin(G.time * 8);
    renderer.render(app.stage);
  }

  function setQuality(q) { const hq = q !== 'lo'; if (hq === HQ) return; HQ = hq; bgKey = null; resize(sizePx) }
  return { draw, resize, app, setQuality, quality: () => HQ ? 'hi' : 'lo', stats: () => ({ units: LU.pc.particleChildren.length, fx: LA.pc.particleChildren.length + LN.pc.particleChildren.length + LD.pc.particleChildren.length + LS.pc.particleChildren.length }) };
}
