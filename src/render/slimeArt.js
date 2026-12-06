// ---- 슬라임 그림 (Canvas 2D 경로) ----
// 원래 drawSlime의 몸통 그리기를 그대로 옮겼다. 레이어별로 나눠 그릴 수 있어서
//  - 아틀라스 생성(흰 몸통을 팀 색으로 tint, 눈·장식은 원래 색) 과
//  - 가챠 패널처럼 캔버스에 직접 그리는 경우(drawSlimeCanvas)
// 둘 다 같은 코드를 쓴다.
import { TY, COL, DARK, LIGHT } from '../config.js';

const ROCK = [1, .84, 1, .9, .97, .86, 1, .9];

// layers: {body, team, slow, detail, eyes, pupils} (생략하면 전부)
// o: {c, k, team, ex, ey, time, fl, x}
export function paintSlime(ctx, T, r, o, layers) {
  const L = layers || ALL;
  const bh = T === 'blackhole', gh = T === 'ghost';
  const { c, k } = o, time = o.time || 0, fl = o.fl || 0, ex = o.ex || 0, ey = o.ey || 0;
  if (L.body) {
    if (T === 'dragon') {
      ctx.fillStyle = k;
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * r * .5, -r * .3);
        ctx.quadraticCurveTo(s * r * 1.9, -r * (1.3 + fl * .3), s * r * 1.7, r * .1);
        ctx.quadraticCurveTo(s * r * 1.3, -r * .1, s * r * 1.1, r * .2);
        ctx.quadraticCurveTo(s * r * .9, 0, s * r * .5, r * .1); ctx.fill();
      }
      ctx.beginPath(); ctx.moveTo(-r * .3, r * .5); ctx.quadraticCurveTo(-r * 1.4, r * .9, -r * 1.5, r * .3); ctx.lineTo(-r * 1.3, r * .55); ctx.quadraticCurveTo(-r * 1.1, r * .6, -r * .2, r * .3); ctx.fill();
    }
    if (T === 'vamp') {
      ctx.fillStyle = o.vampWing || '#1a0a14';
      for (const s of [-1, 1]) {
        ctx.beginPath(); ctx.moveTo(s * r * .4, -r * .2); ctx.lineTo(s * r * 1.6, -r * (.8 + fl * .2)); ctx.lineTo(s * r * 1.35, -r * .25);
        ctx.lineTo(s * r * 1.55, r * .1); ctx.lineTo(s * r * 1.15, 0); ctx.lineTo(s * r * 1.2, r * .35); ctx.lineTo(s * r * .6, r * .25); ctx.fill();
      }
    }
  }
  const body = dy => {
    ctx.beginPath();
    if (T === 'sp') { ctx.moveTo(0, -r * 1.3 + dy); ctx.quadraticCurveTo(r * 1.05, -r * .1 + dy, r * .85, r * .5 + dy); ctx.quadraticCurveTo(0, r * .8 + dy, -r * .85, r * .5 + dy); ctx.quadraticCurveTo(-r * 1.05, -r * .1 + dy, 0, -r * 1.3 + dy) }
    else if (T === 'tk') { for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2 - Math.PI / 8, q = r * ROCK[i]; ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q * .85 + dy) } ctx.closePath() }
    else if (T === 'thorn') { for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2, q = r * (i % 2 ? .92 : 1.32); ctx.lineTo(Math.cos(a) * q, Math.sin(a) * q * .82 + dy) } ctx.closePath() }
    else if (gh) {
      ctx.moveTo(-r, r * .55 + dy); ctx.bezierCurveTo(-r * 1.05, -r * 1.15 + dy, r * 1.05, -r * 1.15 + dy, r, r * .55 + dy);
      for (let i = 0; i < 4; i++) { const x0 = r - (i + .5) * r * .5, w = Math.sin(time * 8 + i) * r * .12; ctx.quadraticCurveTo(x0, r * (.95 + (i % 2 ? -.1 : .15)) + w + dy, r - (i + 1) * r * .5, r * .55 + dy) }
      ctx.closePath();
    }
    else if (bh) { ctx.arc(0, dy, r * .95, 0, 7) }
    else { ctx.moveTo(-r, r * .5 + dy); ctx.bezierCurveTo(-r * 1.05, -r * 1.05 + dy, r * 1.05, -r * 1.05 + dy, r, r * .5 + dy); ctx.quadraticCurveTo(0, r * .78 + dy, -r, r * .5 + dy) }
  };
  const a0 = ctx.globalAlpha;
  if (gh) ctx.globalAlpha = a0 * .62;
  if (L.body) {
    ctx.fillStyle = k; body(r * .14); ctx.fill();
    ctx.fillStyle = c; body(0); ctx.fill();
  }
  // 고화질: 몸통 음영 (왼쪽 위 하이라이트 · 오른쪽 아래 가장자리 어둡게) — 몸통 모양으로 잘라서 칠한다
  if (L.shade) {
    ctx.save(); body(0); ctx.clip();
    const g = ctx.createRadialGradient(-r * .35, -r * .5, r * .1, -r * .1, -r * .15, r * 1.55);
    g.addColorStop(0, 'rgba(255,255,255,.38)'); g.addColorStop(.35, 'rgba(255,255,255,.06)'); g.addColorStop(.7, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.42)');
    ctx.fillStyle = g; ctx.fillRect(-r * 2, -r * 2, r * 4, r * 4);
    ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = r * .09; ctx.beginPath(); ctx.arc(0, 0, r * .78, Math.PI * 1.08, Math.PI * 1.42); ctx.stroke();
    ctx.restore();
  }
  if (L.detail) {
    if (T === 'thorn') { ctx.fillStyle = '#e8ffd0'; for (let i = 0; i < 20; i += 2) { const a = i / 20 * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a) * r * 1.25, Math.sin(a) * r * 1.25 * .82, r * .08, 0, 7); ctx.fill() } }
    if (T === 'ice') { ctx.fillStyle = 'rgba(220,245,255,.45)'; ctx.beginPath(); ctx.moveTo(-r * .9, r * .3); ctx.lineTo(-r * .3, -r * .6); ctx.lineTo(0, r * .1); ctx.closePath(); ctx.moveTo(r * .2, r * .45); ctx.lineTo(r * .6, -r * .4); ctx.lineTo(r * .9, r * .35); ctx.closePath(); ctx.fill() }
  }
  if (L.team && T === 'bomb') { ctx.fillStyle = o.team; ctx.fillRect(-r * .98, r * .08, r * 1.96, r * .22) }
  if (L.detail) {
    if (T === 'dragon') { ctx.fillStyle = 'rgba(255,230,170,.55)'; ctx.beginPath(); ctx.ellipse(0, r * .35, r * .5, r * .28, 0, 0, 7); ctx.fill() }
    if (bh) { ctx.fillStyle = '#fff'; for (let i = 0; i < 6; i++) { const a = i * 1.7 + time * .8, q = r * (.3 + (i % 3) * .18); ctx.globalAlpha = .4 + .4 * Math.sin(time * 5 + i); ctx.fillRect(Math.cos(a) * q, Math.sin(a) * q, 1.6, 1.6) } ctx.globalAlpha = a0 }
  }
  if (L.slow) { ctx.strokeStyle = '#bfe9ff'; ctx.lineWidth = 2.5; body(0); ctx.stroke() }
  if (T === 'tk') { if (L.body) { ctx.strokeStyle = k; ctx.lineWidth = r * .12; ctx.beginPath(); ctx.moveTo(-r * .5, -r * .55); ctx.lineTo(-r * .2, -r * .2); ctx.lineTo(-r * .35, r * .1); ctx.moveTo(r * .55, -r * .3); ctx.lineTo(r * .3, 0); ctx.stroke() } }
  else if (!bh && L.detail) { ctx.fillStyle = 'rgba(255,255,255,.42)'; ctx.beginPath(); ctx.ellipse(-r * .42, -r * .42, r * .26, r * .15, -.6, 0, 7); ctx.fill() }
  if (L.detail) {
    if (T === 'sp') { ctx.fillStyle = 'rgba(190,255,120,.55)'; ctx.beginPath(); ctx.arc(r * .35, r * .25, r * .14, 0, 7); ctx.arc(-r * .1, r * .4, r * .09, 0, 7); ctx.fill() }
    if (T === 'split') {
      ctx.fillStyle = 'rgba(255,255,255,.3)';
      for (const [x, y, q] of [[-r * .42, r * .3, r * .22], [r * .4, r * .32, r * .19]]) {
        ctx.beginPath(); ctx.arc(x, y, q, 0, 7); ctx.fill(); ctx.fillStyle = '#111';
        ctx.fillRect(x - q * .4, y - q * .15, q * .22, q * .3); ctx.fillRect(x + q * .2, y - q * .15, q * .22, q * .3); ctx.fillStyle = 'rgba(255,255,255,.3)';
      }
    }
  }
  // 눈
  const eY = T === 'sp' ? r * .05 : -r * .08;
  if (bh) {
    if (L.eyes) { const g = ctx.globalCompositeOperation; ctx.globalCompositeOperation = o.noLighter ? g : 'lighter'; ctx.fillStyle = '#c9a6ff'; ctx.beginPath(); ctx.ellipse(-r * .3 + ex, eY + ey, r * .18, r * .08, -.3, 0, 7); ctx.ellipse(r * .3 + ex, eY + ey, r * .18, r * .08, .3, 0, 7); ctx.fill(); ctx.globalCompositeOperation = g }
  }
  else if (gh) {
    if (L.eyes) { ctx.fillStyle = '#1a1a2a'; ctx.beginPath(); ctx.ellipse(-r * .3 + ex, eY + ey, r * .15, r * .24, 0, 0, 7); ctx.ellipse(r * .3 + ex, eY + ey, r * .15, r * .24, 0, 0, 7); ctx.fill(); ctx.beginPath(); ctx.ellipse(ex, r * .3, r * .1, r * .14, 0, 0, 7); ctx.fill() }
  }
  else {
    const ang = T === 'vamp' || T === 'dragon' || T === 'thorn';
    if (L.eyes) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(-r * .32 + ex, eY + ey, r * .2, r * (ang ? .18 : .25), ang ? .35 : 0, 0, 7); ctx.ellipse(r * .32 + ex, eY + ey, r * .2, r * (ang ? .18 : .25), ang ? -.35 : 0, 0, 7); ctx.fill() }
    if (L.pupils) { const px = o.pex != null ? o.pex : ex * 1.6, py = o.pey != null ? o.pey : ey * 1.6; ctx.fillStyle = T === 'vamp' ? '#d0021b' : T === 'dragon' ? '#b34700' : '#111'; ctx.beginPath(); ctx.arc(-r * .32 + px, eY + py + r * .04, r * .11, 0, 7); ctx.arc(r * .32 + px, eY + py + r * .04, r * .11, 0, 7); ctx.fill();
      if (o.gloss) { ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.beginPath(); ctx.arc(-r * .35 + px, eY + py - r * .01, r * .045, 0, 7); ctx.arc(r * .29 + px, eY + py - r * .01, r * .045, 0, 7); ctx.fill() } }
    if (ang && L.eyes) { ctx.strokeStyle = o.brow || k; ctx.lineWidth = r * .1; ctx.beginPath(); ctx.moveTo(-r * .55 + ex, eY - r * .28); ctx.lineTo(-r * .15 + ex, eY - r * .15); ctx.moveTo(r * .55 + ex, eY - r * .28); ctx.lineTo(r * .15 + ex, eY - r * .15); ctx.stroke() }
  }
  if (T === 'vamp' && L.eyes) { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(-r * .2 + ex, r * .22); ctx.lineTo(-r * .12 + ex, r * .45); ctx.lineTo(-r * .04 + ex, r * .22); ctx.moveTo(r * .04 + ex, r * .22); ctx.lineTo(r * .12 + ex, r * .45); ctx.lineTo(r * .2 + ex, r * .22); ctx.fill() }
  // 머리 장식
  if (L.detail) {
    if (T === 'bomb') {
      ctx.strokeStyle = '#8a7350'; ctx.lineWidth = r * .15; ctx.beginPath(); ctx.moveTo(0, -r * .75); ctx.quadraticCurveTo(r * .35, -r * 1.15, r * .15, -r * 1.4); ctx.stroke();
      const g = ctx.globalCompositeOperation; ctx.globalCompositeOperation = o.noLighter ? g : 'lighter';
      ctx.fillStyle = Math.sin(time * 30) > 0 ? '#ffd166' : '#ff5d3a'; ctx.beginPath(); ctx.arc(r * .15, -r * 1.45, r * (.2 + .08 * Math.sin(time * 40)), 0, 7); ctx.fill(); ctx.globalCompositeOperation = g;
    }
    if (T === 'heal') { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.ellipse(0, -r * .78, r * .55, r * .28, 0, Math.PI, 0); ctx.fill(); ctx.fillStyle = '#ff4d6d'; ctx.fillRect(-r * .07, -r * 1.0, r * .14, r * .36); ctx.fillRect(-r * .18, -r * .89, r * .36, r * .14) }
    if (T === 'ice') { ctx.fillStyle = '#e6f7ff'; ctx.strokeStyle = '#7cc6e6'; ctx.lineWidth = 1; for (const q of [-.45, 0, .45]) { ctx.beginPath(); ctx.moveTo(q * r - r * .16, -r * .72); ctx.lineTo(q * r, -r * (q ? 1.15 : 1.45)); ctx.lineTo(q * r + r * .16, -r * .72); ctx.closePath(); ctx.fill(); ctx.stroke() } }
    if (T === 'bolt') { ctx.fillStyle = '#fff36b'; ctx.strokeStyle = '#a68a00'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(r * .05, -r * 1.55); ctx.lineTo(-r * .3, -r * .95); ctx.lineTo(-r * .02, -r * .95); ctx.lineTo(-r * .18, -r * .6); ctx.lineTo(r * .3, -r * 1.15); ctx.lineTo(r * .04, -r * 1.15); ctx.closePath(); ctx.fill(); ctx.stroke() }
    if (T === 'dragon') { ctx.fillStyle = '#f3e3c3'; for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * r * .25, -r * .78); ctx.quadraticCurveTo(s * r * .55, -r * 1.25, s * r * .7, -r * 1.35); ctx.quadraticCurveTo(s * r * .55, -r * .95, s * r * .5, -r * .68); ctx.fill() } }
  }
  ctx.globalAlpha = a0;
  if (L.detail && !o.noCrown && (T === 'hero' || T === 'rainbow' || T === 'gold' || bh)) {
    const y = -r * .85, gold = T === 'gold';
    ctx.fillStyle = bh ? '#2a1a4a' : gold ? '#fff6c0' : '#ffd166'; ctx.strokeStyle = bh ? '#b388ff' : '#7a5a00'; ctx.lineWidth = 1.5; ctx.beginPath();
    ctx.moveTo(-r * .5, y); ctx.lineTo(-r * .55, y - r * .5); ctx.lineTo(-r * .25, y - r * .25); ctx.lineTo(0, y - r * .6); ctx.lineTo(r * .25, y - r * .25); ctx.lineTo(r * .55, y - r * .5); ctx.lineTo(r * .5, y); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (bh) { ctx.fillStyle = '#d6b3ff'; ctx.beginPath(); ctx.arc(0, y - r * .2, r * .09, 0, 7); ctx.fill() }
  }
}
const ALL = { body: 1, team: 1, slow: 0, detail: 1, eyes: 1, pupils: 1 };

// 슬라임 종류별 기본 반지름 (그리기용 r = 이 값 × 1.35)
// 전설 슬라임은 화면에서만 크게 그린다 (시뮬레이션 반지름·충돌·사거리는 그대로). 종류로만 정하므로 방장·참가자 화면이 같다.
export const VS = { rainbow: 1.7, blackhole: 1.7 };
export const vs = T => VS[T] || 1;

export const unitR = T => T === 'rainbow' ? 15 : T === 'hero' ? 13 : T === 'gold' ? 11 : (TY[T] && TY[T].r) || 7;

// 실제 색 (원래 drawSlime과 같은 규칙)
export function slimeColors(T, p, hue, hit) {
  const rb = T === 'rainbow', bh = T === 'blackhole';
  let c = rb ? `hsl(${hue},90%,62%)` : T === 'heal' ? LIGHT[p] : bh ? '#1b1030' : T === 'bomb' ? '#3a3a46' : COL[p];
  const k = rb ? `hsl(${hue},70%,32%)` : bh ? '#06030f' : T === 'bomb' ? '#16161c' : DARK[p];
  if (hit) c = '#fff';
  return { c, k, team: COL[p] };
}

// 원래 drawSlime 전체를 캔버스에 그린다 (가챠 패널의 큰 슬라임용, u.fake=1)
export function drawSlimeCanvas(ctx, u, time) {
  const T = u.ty, bh = T === 'blackhole', gh = T === 'ghost', rb = T === 'rainbow';
  const hue = (time * 140 + u.x) % 360;
  const { c, k, team } = slimeColors(T, u.p, hue, u.hit > 0);
  const r = u.r * 1.35;
  const b = gh ? 0 : Math.sin(u.wob + time * 5), sx = 1 + .14 * b, sy = 1 - .14 * b, hop = gh ? r * (.35 + .18 * Math.sin(time * 3 + u.x * .1)) : Math.abs(Math.sin(u.wob * .5)) * r * .35;
  ctx.save(); ctx.translate(u.x, u.y);
  if (u.hero || bh || T === 'dragon' || T === 'bolt') {
    ctx.globalCompositeOperation = 'lighter';
    const gc = rb ? `hsla(${hue},90%,60%,.5)` : bh ? 'rgba(140,80,255,.45)' : T === 'dragon' ? 'rgba(255,120,30,.35)' : T === 'bolt' ? 'rgba(255,240,100,.3)' : 'rgba(255,209,102,.45)';
    const gg = ctx.createRadialGradient(0, 0, r * .3, 0, 0, r * 2.4); gg.addColorStop(0, gc); gg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(0, 0, r * (2.3 + .15 * Math.sin(time * 6)), 0, 7); ctx.fill(); ctx.globalCompositeOperation = 'source-over';
  }
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, r * .62, r * .95 * sx, r * .28, 0, 0, 7); ctx.fill();
  if (bh) { ctx.save(); ctx.rotate(time * 1.5); ctx.globalCompositeOperation = 'lighter'; for (let i = 0; i < 3; i++) { ctx.strokeStyle = i === 1 ? COL[u.p] : 'rgba(179,136,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, r * (1.5 + i * .25), r * (.45 + i * .08), i * .6, 0, 7); ctx.stroke() } ctx.restore() }
  ctx.translate(0, -hop); ctx.scale(sx, sy);
  const fl = Math.sin(time * 14 + u.x);
  paintSlime(ctx, T, r, { c, k, team, ex: u.fx * r * .16, ey: u.fy * r * .1, time, fl }, u.sl > 0 ? { ...ALL, slow: 1 } : null);
  ctx.restore();
}
