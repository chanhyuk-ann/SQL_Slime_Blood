// ---- 이펙트 상태 (FX 파티클 · FL 떠오르는 글자 · FEED 소환 알림 · 토스트 · 흔들림) ----
// 이벤트(ev) → 연출(fx) 매핑. 방장·솔로는 ev로 이벤트를 만들고(방장은 EVQ에 쌓아 전송), 참가자는 받은 이벤트를 fx로 재생한다.
import { CX, COL, GACHA, COMBO_MSG, CN, TY, N, EMO, EMO_T, PING_T } from './config.js';
import { G, nm } from './state.js';
import { tone, fanfare, buzz, legendFanfare } from './audio.js';
import { popKill, showLegendBanner, hideLegendBanner } from './ui/hud.js';

export function say(t, c, d) { G.toast = t; G.toastC = c || '#ffd166'; G.toastT = d || 1.3 }

export function spark(x, y, c, n, sp, l, up) {
  for (let i = 0; i < n; i++) G.FX.push({ x, y, vx: (Math.random() - .5) * sp, vy: (Math.random() - .5) * sp - (up || 0), r: 1.5 + Math.random() * 2.5, c, l: l * (.6 + Math.random() * .6), add: 1, star: Math.random() < .4 });
}

// ---- 공용 이펙트 (방장·참가자 모두 같은 연출) ----
export function spawnFx(u) {
  const FX = G.FX;
  FX.push({ x: u.x, y: u.y, r: u.r * 2.4, c: COL[u.p], l: .25, ring: 1 });
  if ((TY[u.ty] && TY[u.ty].sp) || u.hero) FX.push({ x: u.x, y: u.y, c: u.hero ? '#ffd166' : COL[u.p], l: .7, beam: 1, w: u.hero ? 60 : 30 });
  if (u.hero && G.P[u.p]) {
    const p = G.P[u.p];
    spark(p.bx, p.by, '#ffd166', 26, 320, .8, 60);
    FX.push({ x: p.bx, y: p.by, r: 140, c: '#ffd166', l: .45, ring: 1 });
  }
  if (u.ty === 'rainbow' || u.ty === 'blackhole') legendEntry(u);
}

// 전설 슬라임 등장: 빛기둥 · 연속 충격파 · 화면 흔들림 (보는 사람 모두)
function legendEntry(u) {
  const FX = G.FX, rb = u.ty === 'rainbow', x = u.x, y = u.y, lo = G.LQ;
  const c1 = rb ? '#ffd166' : '#b388ff', c2 = rb ? '#ff7ab6' : '#4de1ff';
  FX.push({ x, y, c: c1, l: 1.1, beam: 1, w: 150 });
  FX.push({ x, y, c: c2, l: .8, beam: 1, w: 90 });
  FX.push({ x, y, r: 110, c: '#fff', l: .3, flash: 1, add: 1 });
  const rings = lo ? 2 : 4;
  for (let i = 0; i < rings; i++) FX.push({ x, y, r: 150 + i * 70, c: rb ? `hsl(${i * 90},95%,65%)` : i % 2 ? '#4de1ff' : '#b388ff', l: .5 - i * .06, ring: 1 });
  const n = lo ? 18 : 42;
  for (let i = 0; i < n; i++) {
    const a = i / n * 6.283, v = 220 + Math.random() * 260;
    FX.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v * .6 - 60, r: 2 + Math.random() * 3, c: rb ? `hsl(${i * 360 / n | 0},95%,65%)` : i % 2 ? '#b388ff' : '#4de1ff', l: .9, add: 1, star: i % 3 === 0 });
  }
  G.shake = Math.max(G.shake, 16);
  tone(70, .7, 'sine', .16, 35); setTimeout(() => tone(rb ? 1568 : 196, .4, rb ? 'triangle' : 'sawtooth', .05, rb ? 2093 : 98), 80);
}

// 전설 소환 알림 배너: 한 번에 하나씩, 밀리면 최대 2개까지 줄 세운다
export const LB_T = 2.8;
export function legendBanner(id, n) {
  if (!G.P[id]) return;
  const b = { id, n, who: id === G.ME ? (G.myNick || '나') : nm(id), l: LB_T };
  if (G.LB) { G.LBQ.push(b); if (G.LBQ.length > 2) G.LBQ.shift(); return }
  startBanner(b);
}
function startBanner(b) {
  G.LB = b;
  G.shake = Math.max(G.shake, 12);
  legendFanfare(); buzz(b.id === G.ME ? [60, 40, 120] : 50);
  showLegendBanner(b, G.LQ);
}

export function deathFx(x, y, p, r, big, gold) {
  const FX = G.FX;
  for (let i = 0; i < (big ? 16 : 6); i++) FX.push({ x, y, vx: (Math.random() - .5) * (big ? 240 : 140), vy: (Math.random() - .5) * (big ? 150 : 90), z: 5, vz: 110 + Math.random() * (big ? 240 : 150), r: 1.8 + Math.random() * (big ? 4 : 2.4), c: COL[p], l: 2, drop: 1 });
  FX.push({ x, y, r: r * 1.8, c: '#fff', l: .12, flash: 1, add: 1 });
  if (big) spark(x, y, gold ? '#ffe680' : '#fff', 20, 360, .6);
  FX.push({ x, y, r: r * (big ? 2.2 : 1.8), c: COL[p], l: .22, ring: 1 });
  FX.push({ x, y, r: big ? 22 : 8 + Math.random() * 4, c: COL[p], l: 6, stain: 1 });
}

export function explodeFx(x, y, p) {
  const FX = G.FX;
  FX.push({ x, y, r: 75, c: '#ffd166', l: .3, ring: 1 });
  FX.push({ x, y, r: 55, c: '#ff5d3a', l: .2, flash: 1 });
  for (let i = 0; i < 14; i++) FX.push({ x, y, vx: (Math.random() - .5) * 380, vy: (Math.random() - .5) * 380, r: 3 + Math.random() * 3, c: i % 2 ? '#ffd166' : '#ff5d3a', l: .45 });
  if (p === G.ME) { G.shake = Math.max(G.shake, 8); tone(110, .25, 'sine', .18, 40) }
}

// 이모티콘 말풍선 · 핑 (화면 좌표). 참가자 본인 것은 누르는 즉시 직접 띄우고, 방장이 되돌려 보낸 이벤트는 건너뛴다.
export function showEmote(id, k) {
  if (!(id >= 0 && id < N && G.P[id] && Number.isInteger(k) && k >= 0 && k < EMO.length)) return;
  G.EMO[id] = { k, l: EMO_T };
  tone(id === G.ME ? 880 : 740, .09, 'triangle', .06, id === G.ME ? 1320 : 1100);
}
export function showPing(id, x, y) {
  if (!(id >= 0 && id < N && G.P[id]) || !isFinite(x) || !isFinite(y)) return;
  G.PING[id] = { x, y, l: PING_T };
  tone(1175, .08, 'sine', .07); setTimeout(() => tone(1568, .14, 'sine', .06), 90);
}

export function ev(e) { if (G.MODE === 'host') G.EVQ.push(e); fx(e) }

export function fx(e) {
  const t = e[0], ME = G.ME, P = G.P, FX = G.FX;
  if (t === 'd') {
    const [, x, y, p, r, big, gold, kl, g] = e;
    deathFx(x, y, p, r, big, gold);
    if (kl === ME && ME >= 0) {
      const me = P[ME];
      if (G.sndT <= 0) { const f = 420 + Math.min(me.combo || 0, 60) * 24; tone(f, .09, 'sine', .09, f * .35); G.sndT = .035 }
      G.FL.push({ x, y: y - 8, t: '+' + g, l: .8, c: gold ? '#ffd700' : me.feverT > 0 ? '#ff7ab6' : '#fff', s: gold ? 34 : g > 1 ? 24 : 18 });
      if (gold) { say('황금 +' + g + '!', '#ffd700'); G.shake = 12; fanfare(); buzz(100) }
      popKill();
    } else if (gold && kl >= 0) say(nm(kl) + ' 황금 강탈', '#a89a88');
  }
  else if (t === 'x') explodeFx(e[1], e[2], e[3]);
  else if (t === 'h') { FX.push({ x: e[1], y: e[2], r: 75, c: '#7dffb0', l: .2, ring: 1 }); spark(e[1], e[2], '#7dffb0', 3, 60, .6, 70) }
  else if (t === 'i') { FX.push({ x: e[1], y: e[2], r: 85, c: '#bfe9ff', l: .3, ring: 1 }); spark(e[1], e[2], '#e6f7ff', 14, 300, .5) }
  else if (t === 'b') {
    const pts = [];
    for (let i = 1; i + 1 < e.length; i += 2) pts.push([e[i], e[i + 1]]);
    if (pts.length > 1) { FX.push({ pts, l: .2, bolt: 1 }); const q = pts[pts.length - 1]; spark(q[0], q[1], '#fff36b', 5, 200, .3) }
  }
  else if (t === 'f') {
    const [, x1, y1, x2, y2] = e, fx_ = (x2 - x1), fy_ = (y2 - y1), d = Math.hypot(fx_, fy_) || 1;
    for (let i = 0; i < 7; i++) { const q = Math.random(); FX.push({ x: x1 + fx_ * q, y: y1 - 6 + fy_ * q, vx: (Math.random() - .5) * 70 + fx_ / d * 90, vy: (Math.random() - .5) * 70 + fy_ / d * 90, r: 3 + Math.random() * 4, c: Math.random() < .5 ? '#ff7b1c' : '#ffd166', l: .35, add: 1 }) }
  }
  else if (t === 'k') {
    FX.push({ x: e[1], y: e[2], r: 28, c: '#fff', l: .18, ring: 1 });
    if (e[4]) { // 무지개 킹: 프리즘 충격파
      const h = Math.random() * 360 | 0, n = G.LQ ? 1 : 3;
      for (let i = 0; i < n; i++) FX.push({ x: e[1], y: e[2], r: 44 + i * 16, c: `hsl(${(h + i * 120) % 360},95%,65%)`, l: .3 - i * .04, ring: 1 });
      FX.push({ x: e[1], y: e[2], r: 26, c: `hsl(${h},95%,75%)`, l: .14, flash: 1, add: 1 });
      spark(e[1], e[2], `hsl(${(h + 60) % 360},95%,70%)`, G.LQ ? 3 : 7, 260, .35);
    }
    if (e[3] === ME) G.shake = Math.max(G.shake, 3);
  }
  else if (t === 't') { const p = P[e[1]]; if (p) G.SH.push({ x1: p.bx, y1: p.by, x2: e[2], y2: e[3], c: COL[e[1]], l: .12 }) }
  else if (t === 'c') {
    const [, i, o, prev] = e, s = G.S[i];
    if (!s) return;
    FX.push({ x: s.x, y: s.y, c: COL[o], l: .9, beam: 1, w: 70 });
    FX.push({ x: s.x, y: s.y, r: 120, c: COL[o], l: .45, ring: 1 });
    spark(s.x, s.y, COL[o], 24, 380, .7, 40);
    if (o === ME) { say(s.n + ' 점령!', COL[o]); fanfare(); G.shake = 8; buzz(60) }
    else if (prev === ME && ME >= 0) { say(s.n + ' 빼앗김', '#e63946'); tone(200, .3, 'sawtooth', .07, 120) }
  }
  else if (t === 'L') {
    const [, nl, pv] = e;
    if (nl === ME && ME >= 0) { say('1등! 현상금이 걸렸다', '#ffd166', 1.6); tone(330, .3, 'sawtooth', .06, 660) }
    else if (pv === ME && ME >= 0 && nl >= 0) say(nm(nl) + '에게 1등 뺏김', '#a89a88', 1);
    if (nl >= 0 && P[nl]) FX.push({ x: P[nl].bx, y: P[nl].by, r: 150, c: '#e63946', l: .5, ring: 1 });
  }
  else if (t === 's') {
    say(e[1], e[2], e[3]);
    if (e[4] === 'gold') { tone(1320, .15, 'triangle', .08); setTimeout(() => tone(1760, .2, 'triangle', .08), 90) }
    else if (e[4] === 'rush') { G.shake = 10; tone(220, .5, 'sawtooth', .08, 440) }
  }
  else if (t === 'm') {
    if (e[1] === ME) {
      const c = e[2];
      FX.push({ x: CX, y: 175, r: 260, c: '#ffd166', l: .4, ring: 1 });
      spark(CX, 175, '#ffd166', 24, 500, .6);
      say(COMBO_MSG[c] || '', c >= 35 ? '#ff006e' : '#ffd166');
      G.shake = Math.max(G.shake, 6 + c / 8);
      tone(880, .12, 'square', .07, 1760);
    }
  }
  else if (t === 'v') { if (e[1] === ME) { say('FEVER!!', '#ff006e', 1.6); G.shake = 14; fanfare(); buzz([40, 40, 80]) } }
  else if (t === 'fe') { if (e[1] === ME) say('피버 종료', '#a89a88', .8) }
  else if (t === 'H') { if (e[1] === ME) { say('킹슬라임 등장!', '#ffd166'); G.shake = Math.max(G.shake, 10); fanfare(); buzz(80) } }
  else if (t === 'ls') {
    const g = GACHA[e[2]] || GACHA.find(o => o.r === 3), r = g.r, id = e[1];
    if (id === ME || !P[id]) return;
    // 희귀 이상 소환 알림: 화면 위쪽 알림 줄(최대 4개). 전설은 배너가 떠 있는 동안 맨 위에 고정하고, 전설 배너·팡파르까지
    const it = { id, r, n: g.n, l: r === 3 ? 4.5 : 3.2, pin: r === 3 ? LB_T : 0 };
    if (r === 3) G.FEED.unshift(it);
    else { let k = 0; while (k < G.FEED.length && G.FEED[k].pin > 0) k++; G.FEED.splice(k, 0, it) }
    if (G.FEED.length > 4) G.FEED.length = 4;
    if (r === 3) legendBanner(id, g.n);
    else tone(r === 2 ? 988 : 784, .12, 'triangle', .05, r === 2 ? 1480 : 1047);
  }
  else if (t === 'g') {
    if (e[1] === ME && G.MODE === 'client' && G.gacha && !G.gacha.rev && !G.gacha.g) { if (e[2] < 0) G.gacha = null; else G.gacha.g = GACHA[e[2]] }
  }
  else if (t === 'E') { if (!(G.MODE === 'client' && e[1] === ME)) showEmote(e[1], e[2]) }
  else if (t === 'G') { if (!(G.MODE === 'client' && e[1] === ME)) showPing(e[1], +e[2], +e[3]) }
  else if (t === 'q') { say((G.NICKS[e[1]] || CN[e[1]]) + ' 퇴장 · AI가 이어받음', '#a89a88', 1.4) }
}

// 모든 모드: 유닛 주변 반짝이 (원래 draw 안에 있던 피버 배경 반짝이도 여기서 만든다)
export function ambient() {
  const FX = G.FX;
  for (const u of G.U) {
    if (u.gold && Math.random() < .35) spark(u.x + (Math.random() - .5) * 20, u.y - 8, '#ffe680', 1, 30, .6, 40);
    else if (u.ty === 'rainbow') {
      // 움직이면 무지개 꼬리 (그 자리에 떨어져 천천히 사라지는 빛 알갱이)
      const mv = u._mx != null && (u.x - u._mx) ** 2 + (u.y - u._my) ** 2 > .04;
      u._mx = u.x; u._my = u.y;
      if (mv && Math.random() < (G.LQ ? .35 : .9)) FX.push({ x: u.x - u.fx * 18 + (Math.random() - .5) * 22, y: u.y + 8 + (Math.random() - .5) * 10, vx: (Math.random() - .5) * 14, vy: -14 - Math.random() * 16, r: 2.4 + Math.random() * 2.6, c: `hsl(${(G.time * 140 + u.x) % 360 | 0},95%,66%)`, l: .75, add: 1, star: Math.random() < .3 });
      else if (Math.random() < .25) spark(u.x + (Math.random() - .5) * 40, u.y - 10, `hsl(${Math.random() * 360 | 0},90%,65%)`, 1, 40, .7, 30);
    }
    else if (u.ty === 'blackhole') { /* 입자는 렌더러가 해석식으로 그린다 */ }
    else if (u.ty === 'bolt' && Math.random() < .08) spark(u.x + (Math.random() - .5) * 16, u.y - u.r, '#fff36b', 1, 90, .25);
    else if (u.ty === 'dragon' && Math.random() < .06) spark(u.x + u.fx * u.r, u.y - u.r * .5, '#ff9f1c', 1, 40, .4, 30);
    if (u.sl > 0 && Math.random() < .08) spark(u.x, u.y - 4, '#e6f7ff', 1, 40, .5, 20);
    if (u.p === G.ME && G.FV && Math.random() < .04) spark(u.x, u.y, '#ff7ab6', 1, 30, .5, 50);
  }
  if (G.MODE !== 'client') for (const q of G.PR) if (Math.random() < .5) FX.push({ x: q.x, y: q.y, r: 2.2, c: '#b6ff5c', l: .22, add: 1 });
}

// 피버 배경 반짝이 (원래 draw()에서 만들던 것 — 그리기 직전에 호출)
export function feverSparkle() {
  if (G.FV && G.running && Math.random() < .5) spark(CX + (Math.random() - .5) * 800, 500 + (Math.random() - .5) * 800, '#ff7ab6', 1, 20, .8, 40);
}

export function fxStep(dt) {
  const st = [];
  for (const f of G.FX) {
    f.l -= dt;
    if (f.drop) {
      f.x += f.vx * dt; f.y += f.vy * dt; f.z += f.vz * dt; f.vz -= 650 * dt;
      if (f.z <= 0) { f.l = 0; st.push({ x: f.x, y: f.y, r: f.r * 1.3, c: f.c, l: 4, stain: 1 }) }
      continue;
    }
    if (f.vx != null) { f.x += f.vx * dt; f.y += f.vy * dt; const dmp = f.add ? .94 : .9; f.vx *= dmp; f.vy *= dmp; if (f.g) f.vy += f.g * dt }
  }
  for (const x of st) G.FX.push(x);
  G.FX = G.FX.filter(f => f.l > 0);
  if (G.FX.length > 900) G.FX.splice(0, G.FX.length - 900);
  for (const f of G.FL) { f.l -= dt; f.y -= 50 * dt }
  G.FL = G.FL.filter(f => f.l > 0);
  if (G.FL.length > 40) G.FL.splice(0, G.FL.length - 40);
  for (const s of G.SH) s.l -= dt;
  G.SH = G.SH.filter(s => s.l > 0);
  if (G.ripple) { G.ripple.l -= dt; if (G.ripple.l <= 0) G.ripple = null }
  for (let i = 0; i < N; i++) {
    const m = G.EMO[i], q = G.PING[i];
    if (m && (m.l -= dt) <= 0) G.EMO[i] = null;
    if (q && (q.l -= dt) <= 0) G.PING[i] = null;
  }
  for (const f of G.FEED) { f.l -= dt; if (f.pin > 0) f.pin -= dt }
  if (G.LB) {
    G.LB.l -= dt;
    if (G.LB.l <= 0) { G.LB = null; if (G.LBQ.length) startBanner(G.LBQ.shift()); else hideLegendBanner() }
  }
  G.FEED = G.FEED.filter(f => f.l > 0);
  if (G.toastT > 0) G.toastT -= dt;
  G.shake *= Math.pow(.02, dt);
  if (G.shake < .3) G.shake = 0;
  G.sndT -= dt;
}
