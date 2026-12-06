// ---- 시뮬레이션 한 스텝 (솔로·방장만 실행) ----
import { TY, MULT, CX, CY, ARENA, GAME, CAP, N } from '../config.js';
import { G, has } from '../state.js';
import { ev, spark } from '../fx.js';
import { tone } from '../audio.js';
import { buildGrid, near, nearestEnemy } from './grid.js';
import { spawn, spawnGold } from './spawn.js';
import { hurt, explode, mult } from './combat.js';
import { aiThink } from './ai.js';
import { updateRanks } from './leader.js';
import { shrineStep } from './shrines.js';
import { readInputs } from '../net/room.js';
import { finish } from '../ui/end.js';

const cnt = new Array(N + 1).fill(0);
const pref = {};
for (const k in MULT) pref[k] = Object.keys(MULT[k]).find(q => MULT[k][q] > 1);

export function step(dt) {
  const P = G.P;
  G.time += dt;
  readInputs();
  for (const p of P) {
    if (p.comboT > 0) { p.comboT -= dt; if (p.comboT <= 0) p.combo = 0 }
    if (p.feverT > 0) { p.feverT -= dt; if (p.feverT <= 0) { p.feverT = 0; ev(['fe', p.id]) } }
  }
  updateRanks(dt);
  G.goldT -= dt;
  if (G.goldT <= 0) { G.goldT = 22; if (!G.U.some(u => u.gold)) spawnGold() }
  if (!G.rushSaid && GAME - G.time <= 30) { G.rushSaid = true; ev(['s', '라스트 30초! 킬 2배', '#e63946', 2, 'rush']) }
  // 둥지별 일반 유닛 수 (원래는 둥지마다 U 전체를 다시 셌다 — 같은 값을 한 번에 센다)
  cnt.fill(0);
  for (const u of G.U) if (!u.hero && !u.dead) cnt[u.p]++;
  for (const p of P) {
    const n = cnt[p.id];
    const fv = p.feverT > 0 ? .7 : 1;
    p.spawn -= dt;
    const iv = Math.max(.35, TY[p.prod].iv * Math.pow(.86, p.lv.prod) * fv * (has(p.id, 'spawn') ? .7 : 1) * (p.id === G.leader ? 1.25 + Math.min(.6, (G.leadR - 1) * 1.2) : 1) * (G.lows.includes(p.id) ? .85 : 1));
    if (p.spawn <= 0) { p.spawn = iv; if (n < CAP + G.capBonus + (fv < 1 ? 10 : 0) - (p.id === G.leader ? 10 + Math.min(15, (G.leadR - 1) * 30 | 0) : 0)) spawn(p, false) }
    if (!p.human) { p.ai -= dt; if (p.ai <= 0) aiThink(p) }
  }
  buildGrid();
  for (const u of G.U) {
    if (u.dead) continue;
    if (u.hit > 0) u.hit -= dt;
    if (u.pop > 0) u.pop -= dt;
    if (u.gold) {
      const dx = u.wx - u.x, dy = u.wy - u.y, d = Math.hypot(dx, dy);
      if (d < 10) { const a = Math.random() * 7, r = Math.random() * 200; u.wx = CX + Math.cos(a) * r; u.wy = CY + Math.sin(a) * r }
      else { u.x += dx / d * u.spd * dt; u.y += dy / d * u.spd * dt; u.fx = dx / d; u.fy = dy / d; u.wob += dt * 16 }
      continue;
    }
    const p = P[u.p], fv = p.feverT > 0, st = TY[u.ty], rng = (st && st.rng) || 0;
    u.cd -= dt; u.rt -= dt;
    if (u.sl > 0) u.sl -= dt;
    if (u.ty === 'blackhole') {
      near(u.x, u.y, 140, v => { if (v.p !== u.p && !v.dead && !v.gold && !v.hero) { const dx = u.x - v.x, dy = u.y - v.y, d = Math.hypot(dx, dy) || 1; if (d < 140 && d > u.r + v.r) { v.x += dx / d * 45 * dt; v.y += dy / d * 45 * dt } } });
      u.ab -= dt;
      if (u.ab <= 0) { u.ab = .5; near(u.x, u.y, 60, v => { if (v.p !== u.p && !v.dead && (v.x - u.x) ** 2 + (v.y - u.y) ** 2 < 3600) hurt(v, 12 * (1 + .25 * p.lv.atk), u.p) }) }
    }
    if (u.ty === 'heal' || u.ty === 'ice') {
      u.ab -= dt;
      if (u.ab <= 0) {
        if (u.ty === 'heal') { u.ab = .6; near(u.x, u.y, 75, v => { if (v.p === u.p && !v.dead && v.hp < v.max && (v.x - u.x) ** 2 + (v.y - u.y) ** 2 < 5625) v.hp = Math.min(v.max, v.hp + 5 * (1 + .2 * p.lv.hp)) }); ev(['h', u.x | 0, u.y | 0]) }
        else { u.ab = 2.6; let any = 0; near(u.x, u.y, 85, v => { if (v.p !== u.p && !v.dead && !v.gold && (v.x - u.x) ** 2 + (v.y - u.y) ** 2 < 7225) { v.sl = 2; any = 1; hurt(v, 4, u.p) } }); if (any) ev(['i', u.x | 0, u.y | 0]) }
      }
    }
    if (u.dead) continue;
    if (u.rt <= 0 || (u.t && u.t.dead)) { u.t = nearestEnemy(u.x, u.y, u.p, u.hero ? 110 : rng ? 120 : 85, MULT[u.ty] ? pref[u.ty] : null); u.rt = .25 + Math.random() * .15 }
    let tx, ty, stop;
    const R = p.R[p.human ? u.sq : 0];
    if (u.t) { tx = u.t.x; ty = u.t.y; stop = u.r + u.t.r + 4 + rng }
    else { tx = R.x + u.ox; ty = R.y + u.oy; stop = 6 }
    const dx = tx - u.x, dy = ty - u.y, d = Math.hypot(dx, dy) || 1, spd = u.spd * 1.15 * (fv ? 1.4 : 1) * (u.sl > 0 ? .4 : 1);
    if (d > stop) { const m = Math.min(d - stop, spd * dt); u.x += dx / d * m; u.y += dy / d * m; u.fx = dx / d; u.fy = dy / d; u.wob += dt * (fv ? 24 : 14) }
    else if (u.t && u.cd <= 0) {
      if (u.ty === 'bomb') { u.boomed = 1; u.dead = true; explode(u); continue }
      const base = (u.hero ? (20 + p.lv.atk * 3) * (u.ty === 'rainbow' ? 1.6 : 1) : st.dmg * (1 + .25 * p.lv.atk)) * (fv ? 1.4 : 1) * (has(u.p, 'war') ? 1.25 : 1);
      u.cd = (u.hero ? .8 : st.cd) * (fv ? .8 : 1); u.fx = dx / d; u.fy = dy / d;
      if (u.ty === 'bolt') {
        let cur = u.t, dd = base;
        const pts = [u.x | 0, (u.y - u.r * 1.6) | 0], hit = new Set();
        for (let i = 0; i < 4 && cur; i++) {
          hit.add(cur); pts.push(cur.x | 0, cur.y | 0); hurt(cur, dd, u.p); dd *= .75;
          let nx = null, bd = 4900;
          near(cur.x, cur.y, 70, v => { if (v.p !== u.p && !v.dead && !hit.has(v)) { const q = (v.x - cur.x) ** 2 + (v.y - cur.y) ** 2; if (q < bd) { bd = q; nx = v } } });
          cur = nx;
        }
        ev(['b', ...pts]);
        if (u.p === G.ME) tone(1600, .06, 'sawtooth', .03, 500);
      }
      else if (u.ty === 'dragon') { const x2 = u.t.x, y2 = u.t.y; near(x2, y2, 45, v => { if (v.p !== u.p && !v.dead && (v.x - x2) ** 2 + (v.y - y2) ** 2 < 2025) hurt(v, base, u.p) }); ev(['f', u.x | 0, u.y | 0, x2 | 0, y2 | 0]) }
      else if (u.hero) { const x2 = u.t.x, y2 = u.t.y; near(x2, y2, 28, v => { if (v.p !== u.p && !v.dead && (v.x - x2) ** 2 + (v.y - y2) ** 2 < 784) hurt(v, base, u.p) }); ev(u.ty === 'rainbow' ? ['k', x2 | 0, y2 | 0, u.p, 1] : ['k', x2 | 0, y2 | 0, u.p]) }
      else if (rng) G.PR.push({ x: u.x + u.fx * u.r, y: u.y + u.fy * u.r, t: u.t, dmg: base * mult(u.ty, u.t.ty), o: u.p });
      else { const dm = base * mult(u.ty, u.t.ty); hurt(u.t, dm, u.p, u); if (u.ty === 'vamp') { u.hp = Math.min(u.max, u.hp + dm * .6); if (Math.random() < .5) spark(u.x, u.y - 4, '#ff4d6d', 2, 60, .4, 50) } }
    }
    const ex = u.x - CX, ey = u.y - CY, ed = Math.hypot(ex, ey);
    if (ed > ARENA - u.r) { u.x = CX + ex / ed * (ARENA - u.r); u.y = CY + ey / ed * (ARENA - u.r) }
  }
  for (const q of G.PR) {
    if (q.t.dead) { q.done = 1; continue }
    const dx = q.t.x - q.x, dy = q.t.y - q.y, d = Math.hypot(dx, dy);
    if (d < 8) { hurt(q.t, q.dmg, q.o); q.done = 1; spark(q.x, q.y, '#b6ff5c', 4, 120, .3) }
    else { q.x += dx / d * 330 * dt; q.y += dy / d * 330 * dt }
  }
  G.PR = G.PR.filter(q => !q.done);
  for (const u of G.U) {
    if (u.dead) continue;
    near(u.x, u.y, u.r + 13, v => {
      if (v === u || v.dead) return;
      const dx = v.x - u.x, dy = v.y - u.y, d = Math.hypot(dx, dy) || .01, m = u.r + v.r - d;
      if (m > 0) { const k = m / d * .25; u.x -= dx * k; u.y -= dy * k; v.x += dx * k; v.y += dy * k }
    });
  }
  for (const p of P) {
    p.tower -= dt;
    if (p.tower > 0) continue;
    const e = nearestEnemy(p.bx, p.by, p.id, 115);
    if (e && !e.gold) { p.tower = .55; hurt(e, 16, null); ev(['t', p.id, e.x | 0, e.y | 0]) }
  }
  shrineStep(dt);
  G.U = G.U.filter(u => !u.dead);
  if (G.time >= GAME) finish();
}
