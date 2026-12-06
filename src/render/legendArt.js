// ---- 전설 슬라임 전용 그림 (아틀라스에 한 번만 그린다) ----
// 무지개 킹: 무지개 몸통 프레임 · 반짝 띠 · 망토(팀 색 tint) · 장식 왕관 · 무지개 후광
// 블랙홀: 검은 핵 · 강착원반(뒤/앞 반쪽, 회전 프레임) · 팀 색 고리 · 보라/하늘 테두리 빛
// 시간에 따라 변하는 부분은 프레임을 몇 장 미리 그려 두고 렌더러가 고른다 (매 프레임 새로 그리지 않음).
const TAU = Math.PI * 2;
export const PRISM_F = 8, SHEEN_F = 4, CAPE_F = 4, DISK_F = 6;
// 왕관 텍스처 중심 (몸통 좌표, r 배수) · 보석 위치 (반짝임용)
export const CROWN_Y = -1.2;
export const GEMS = [[0, -.82, 1.2], [-.33, -.82, .9], [.33, -.82, .9], [0, -1.3, 1], [0, -1.62, .8], [-.62, -1.27, .6], [.62, -1.27, .6]];
const DISK_T = .34; // 강착원반 기울기 (세로 납작함)

function slimePath(ctx, r, dy = 0) {
  ctx.beginPath();
  ctx.moveTo(-r, r * .5 + dy); ctx.bezierCurveTo(-r * 1.05, -r * 1.05 + dy, r * 1.05, -r * 1.05 + dy, r, r * .5 + dy); ctx.quadraticCurveTo(0, r * .78 + dy, -r, r * .5 + dy);
}
function hueGrad(ctx, r, o, s, l) {
  const g = ctx.createLinearGradient(-r, -r * .9, r, r * .9);
  for (let i = 0; i <= 6; i++) g.addColorStop(i / 6, `hsl(${(o + i * 60) % 360},${s}%,${l}%)`);
  return g;
}
function capePath(ctx, r, fl) {
  ctx.beginPath();
  ctx.moveTo(-r * .62, -r * .32);
  ctx.quadraticCurveTo(-r * 1.28, r * .05, -r * (1.32 + fl * .06), r * .8);
  for (let i = 0; i < 4; i++) {
    const x0 = -r * 1.32 + (i + .5) * r * .66, x1 = -r * 1.32 + (i + 1) * r * .66, w = Math.sin(fl * 2.4 + i * 1.7) * r * .07;
    ctx.quadraticCurveTo(x0, r * (.98 + (i % 2 ? -.04 : .06)) + w, x1 + (i === 3 ? fl * r * .06 : 0), r * .8);
  }
  ctx.quadraticCurveTo(r * 1.28, r * .05, r * .62, -r * .32);
  ctx.closePath();
}

// add(key, halfW, paint, halfH) — atlas.js의 add와 같은 모양
export function addLegendTextures(add, rRb, rBh) {
  // ---- 무지개 킹 ----
  {
    const r = rRb;
    for (let f = 0; f < PRISM_F; f++) add(`rb:prism:${f}`, r * 1.1 + 2, ctx => {
      const o = f / PRISM_F * 360;
      ctx.fillStyle = hueGrad(ctx, r, o + 30, 70, 30); slimePath(ctx, r, r * .14); ctx.fill();
      ctx.fillStyle = hueGrad(ctx, r, o, 92, 62); slimePath(ctx, r); ctx.fill();
      ctx.save(); slimePath(ctx, r); ctx.clip();
      // 안쪽 젤리 층: 밝은 속살 + 테두리
      const rg = ctx.createRadialGradient(-r * .2, -r * .25, r * .05, 0, 0, r * 1.1);
      rg.addColorStop(0, 'rgba(255,255,255,.5)'); rg.addColorStop(.45, 'rgba(255,255,255,.1)'); rg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rg; ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
      ctx.save(); ctx.translate(0, r * .08); ctx.scale(.72, .72); slimePath(ctx, r); ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = r * .05; ctx.stroke();
      ctx.restore();
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = r * .04; slimePath(ctx, r); ctx.stroke();
    }, r * 1.0 + 2);
    for (let f = 0; f < SHEEN_F; f++) add(`rb:sheen:${f}`, r * 1.1 + 2, ctx => {
      ctx.save(); slimePath(ctx, r); ctx.clip(); ctx.rotate(-.6);
      const px = -r * 1.5 + f / (SHEEN_F - 1) * r * 3, g = ctx.createLinearGradient(px - r * .32, 0, px + r * .32, 0);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, 'rgba(255,255,255,.8)'); g.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4); ctx.restore();
    }, r * 1.0 + 2);
    for (let f = 0; f < CAPE_F; f++) {
      const fl = Math.sin(f / CAPE_F * TAU);
      // 망토 천: 흰색 음영으로 그려 팀 색으로 tint
      add(`rb:cape:${f}`, r * 1.45 + 2, ctx => {
        capePath(ctx, r, fl);
        const g = ctx.createLinearGradient(-r * 1.3, 0, r * 1.3, 0);
        g.addColorStop(0, '#9a9a9a'); g.addColorStop(.25, '#ffffff'); g.addColorStop(.5, '#b0b0b0'); g.addColorStop(.75, '#f0f0f0'); g.addColorStop(1, '#8a8a8a');
        ctx.fillStyle = g; ctx.fill();
        ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = r * .05;
        for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * .8, -r * .05); ctx.quadraticCurveTo(s * r * 1.0, r * .4, s * r * (.95 + fl * .04), r * .85); ctx.stroke() }
      }, r * 1.1 + 2);
      // 금색 테두리 · 흰 털 장식 (tint 안 함)
      add(`rb:trim:${f}`, r * 1.45 + 2, ctx => {
        capePath(ctx, r, fl);
        ctx.strokeStyle = '#7a5a00'; ctx.lineWidth = r * .11; ctx.stroke();
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = r * .06; ctx.stroke();
        ctx.fillStyle = '#fff';
        for (let i = 0; i < 9; i++) { const x = -r * 1.2 + i * r * .3; ctx.beginPath(); ctx.arc(x, r * (.86 + Math.sin(fl * 2.4 + i) * .04), r * .045, 0, TAU); ctx.fill() }
      }, r * 1.1 + 2);
    }
    // 장식 왕관 (텍스처 중심 = 몸통 좌표 y = CROWN_Y*r)
    add('rb:crown', r * .78 + 2, ctx => {
      ctx.translate(0, -CROWN_Y * r);
      const y = -r * .72, P = [[-.62, .55], [-.465, .3], [-.31, .72], [-.155, .32], [0, .92], [.155, .32], [.31, .72], [.465, .3], [.62, .55]];
      ctx.beginPath(); ctx.moveTo(-r * .58, y);
      for (const [px, h] of P) ctx.lineTo(px * r, y - h * r);
      ctx.lineTo(r * .58, y); ctx.closePath();
      const g = ctx.createLinearGradient(0, y - r * .92, 0, y);
      g.addColorStop(0, '#fff6c8'); g.addColorStop(.45, '#ffd166'); g.addColorStop(1, '#c98a00');
      ctx.fillStyle = g; ctx.fill(); ctx.strokeStyle = '#5a3d00'; ctx.lineWidth = r * .05; ctx.lineJoin = 'round'; ctx.stroke();
      // 안쪽 세공선
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = r * .025; ctx.beginPath();
      for (const s of [-1, 1]) { ctx.moveTo(s * r * .31, y - r * .24); ctx.lineTo(s * r * .31, y - r * .6); }
      ctx.moveTo(0, y - r * .24); ctx.lineTo(0, y - r * .78); ctx.stroke();
      // 띠
      const bg = ctx.createLinearGradient(0, y - r * .22, 0, y);
      bg.addColorStop(0, '#ffe58a'); bg.addColorStop(1, '#b07800');
      ctx.fillStyle = bg; ctx.beginPath(); ctx.rect(-r * .62, y - r * .22, r * 1.24, r * .22); ctx.fill(); ctx.strokeStyle = '#5a3d00'; ctx.lineWidth = r * .04; ctx.stroke();
      // 끝 진주
      for (const [px, h] of P) if (h > .5) { const pg = ctx.createRadialGradient(px * r - r * .025, y - h * r - r * .03, 0, px * r, y - h * r, r * .08); pg.addColorStop(0, '#fff'); pg.addColorStop(1, '#e6d3a8'); ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px * r, y - h * r, r * .075, 0, TAU); ctx.fill() }
      // 보석
      const gem = (gx, gy, q, c1, c2) => { const gg = ctx.createRadialGradient(gx - q * .35, gy - q * .35, 0, gx, gy, q); gg.addColorStop(0, '#fff'); gg.addColorStop(.35, c1); gg.addColorStop(1, c2); ctx.fillStyle = gg; ctx.beginPath(); ctx.moveTo(gx, gy - q); ctx.lineTo(gx + q, gy); ctx.lineTo(gx, gy + q); ctx.lineTo(gx - q, gy); ctx.closePath(); ctx.fill(); ctx.strokeStyle = 'rgba(40,20,0,.7)'; ctx.lineWidth = r * .02; ctx.stroke() };
      gem(0, y - r * .11, r * .12, '#ff3d6e', '#8a0024');
      gem(-r * .33, y - r * .11, r * .085, '#4da3ff', '#0a2a80');
      gem(r * .33, y - r * .11, r * .085, '#3dffb0', '#006a40');
      gem(0, y - r * .58, r * .08, '#c9f6ff', '#3a8ab0');
    }, r * .62 + 2);
    // 무지개 후광 고리 (반지름 56, 크기는 렌더러가 맞춘다)
    add('rb:halo', 66, ctx => {
      for (const [lw, a] of [[13, .22], [5, 1]]) for (let i = 0; i < 36; i++) { ctx.strokeStyle = `hsla(${i * 10},100%,66%,${a})`; ctx.lineWidth = lw; ctx.beginPath(); ctx.arc(0, 0, 56, i / 36 * TAU, (i + 1.15) / 36 * TAU); ctx.stroke() }
      ctx.fillStyle = '#fff';
      for (let i = 0; i < 8; i++) { const a = i / 8 * TAU, cx = Math.cos(a) * 56, cy = Math.sin(a) * 56, q = i % 2 ? 4 : 7; ctx.beginPath(); ctx.moveTo(cx, cy - q); ctx.lineTo(cx + q * .25, cy - q * .25); ctx.lineTo(cx + q, cy); ctx.lineTo(cx + q * .25, cy + q * .25); ctx.lineTo(cx, cy + q); ctx.lineTo(cx - q * .25, cy + q * .25); ctx.lineTo(cx - q, cy); ctx.lineTo(cx - q * .25, cy - q * .25); ctx.fill() }
    });
  }
  // ---- 블랙홀 ----
  {
    const r = rBh, Ro = r * 2.15, Ri = r * 1.0;
    add('bh:core', r + 2, ctx => {
      const g = ctx.createRadialGradient(-r * .12, -r * .12, 0, 0, 0, r * .95);
      g.addColorStop(0, '#000'); g.addColorStop(.55, '#030008'); g.addColorStop(.8, '#1d0b3d'); g.addColorStop(.93, '#5b2bb5'); g.addColorStop(1, '#a88bff');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * .95, 0, TAU); ctx.fill();
      ctx.lineWidth = r * .05;
      for (let i = 0; i < 3; i++) { ctx.strokeStyle = `rgba(150,110,255,${.18 - i * .04})`; ctx.beginPath(); ctx.arc(0, 0, r * (.45 + i * .14), i * 2.1, i * 2.1 + 2.2); ctx.stroke() }
    });
    // 줄무늬: 6방향 대칭이라 60°만 돌리면 처음 모양 → 8프레임으로 끊김 없이 회전
    let sd = 7; const rnd = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646 };
    const ST = [];
    for (let i = 0; i < 7; i++) ST.push({ q: rnd(), a: rnd() * TAU, len: .35 + rnd() * .6, w: r * (.05 + rnd() * .09), c: ['rgba(255,240,255,.75)', 'rgba(200,160,255,.7)', 'rgba(120,220,255,.6)', 'rgba(255,190,240,.55)'][i % 4] });
    for (let f = 0; f < DISK_F; f++) for (const front of [0, 1]) add(`bh:disk${front ? 'F' : 'B'}:${f}`, Ro + 2, ctx => {
      ctx.save(); ctx.beginPath(); front ? ctx.rect(-Ro - 2, 0, Ro * 2 + 4, Ro) : ctx.rect(-Ro - 2, -Ro, Ro * 2 + 4, Ro); ctx.clip();
      ctx.scale(1, DISK_T);
      const g = ctx.createRadialGradient(0, 0, Ri, 0, 0, Ro);
      g.addColorStop(0, 'rgba(255,240,255,.95)'); g.addColorStop(.1, 'rgba(200,150,255,.85)'); g.addColorStop(.4, 'rgba(120,60,230,.55)'); g.addColorStop(.75, 'rgba(60,20,140,.25)'); g.addColorStop(1, 'rgba(40,10,90,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, Ro, 0, TAU); ctx.arc(0, 0, Ri, 0, TAU); ctx.fill('evenodd');
      const rot = f / DISK_F * TAU / 6;
      for (let k = 0; k < 6; k++) for (const s of ST) { const a = s.a + k * TAU / 6 + rot; ctx.strokeStyle = s.c; ctx.lineWidth = s.w; ctx.beginPath(); ctx.arc(0, 0, Ri + (Ro - Ri) * (.08 + s.q * .7), a, a + s.len); ctx.stroke() }
      ctx.restore();
    }, Ro * DISK_T + 2);
    // 팀 색 고리 (원반 면, 뒤/앞 반쪽)
    for (const front of [0, 1]) add(`bh:team${front ? 'F' : 'B'}`, r * 1.9 + 3, ctx => {
      ctx.save(); ctx.beginPath(); front ? ctx.rect(-r * 2, 0, r * 4, r * 2) : ctx.rect(-r * 2, -r * 2, r * 4, r * 2); ctx.clip();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = r * .09; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.8, r * 1.8 * DISK_T, 0, 0, TAU); ctx.stroke(); ctx.restore();
    }, r * 1.8 * DISK_T + 3);
    // 테두리 빛 (가산)
    add('bh:rim', r * 1.35, ctx => {
      ctx.shadowColor = '#b388ff'; ctx.shadowBlur = r * .5;
      const g = ctx.createLinearGradient(-r, -r, r, r); g.addColorStop(0, '#e0ccff'); g.addColorStop(.5, '#8a5cff'); g.addColorStop(1, '#4de1ff');
      ctx.strokeStyle = g; ctx.lineWidth = r * .1; ctx.beginPath(); ctx.arc(0, 0, r * .97, 0, TAU); ctx.stroke();
    });
  }
}
