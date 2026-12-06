// ---- 피해 · 처치 · 폭발 · 킹슬라임 등장 ----
import { TY, MULT, GAME, KMAX, COMBO_MSG } from '../config.js';
import { G, has } from '../state.js';
import { ev, spark } from '../fx.js';
import { near } from './grid.js';
import { spawn } from './spawn.js';

export const mult = (a, b) => (MULT[a] && MULT[a][b]) || 1;

export function explode(v) {
  const R = 75, d = 45 * (1 + .25 * G.P[v.p].lv.atk);
  ev(['x', v.x | 0, v.y | 0, v.p]);
  near(v.x, v.y, R, e => { if (e.p !== v.p && !e.dead && (e.x - v.x) ** 2 + (e.y - v.y) ** 2 < R * R) hurt(e, e.hero ? d * .6 : d, v.p) });
}

// 살아 있는 킹슬라임 수 (원래 U.filter(...).length와 같은 값, 배열을 만들지 않음)
function aliveKings(pid) {
  let n = 0;
  for (const u of G.U) if (u.p === pid && u.ty === 'hero' && !u.dead) n++;
  return n;
}

export function hurt(v, dmg, killer, att) {
  if (v.dead) return;
  if (v.ty === 'ghost' && Math.random() < .5) { if (Math.random() < .25) G.FL.push({ x: v.x, y: v.y - 12, t: 'MISS', l: .5, c: '#d8d8ff', s: 14 }); return }
  if (v.ty === 'thorn' && att && !att.dead && att.p !== v.p) { hurt(att, dmg * .45, v.p); if (Math.random() < .3) spark(v.x, v.y, '#c9ff7a', 2, 120, .25) }
  v.hp -= dmg; v.hit = .08;
  if (Math.random() < .3) G.FX.push({ x: v.x + (Math.random() - .5) * v.r, y: v.y - Math.random() * v.r, vx: (Math.random() - .5) * 170, vy: -Math.random() * 130, r: 1.6, c: '#fff', l: .18, add: 1 });
  if (v.hp > 0) return;
  v.dead = true;
  const big = !!(v.hero || v.gold);
  if (v.ty === 'split') for (let i = 0; i < 4; i++) spawn(G.P[v.p], false, 'sw', v.x, v.y);
  if (v.ty === 'bomb' && !v.boomed) { v.boomed = 1; explode(v) }
  let g = 0;
  const k = killer == null ? null : G.P[killer];
  if (k) {
    g = v.gold ? 10 : v.hero ? 5 : TY[v.ty].sp || 1;
    if (v.p === G.leader && killer !== G.leader) g += 1;
    if (GAME - G.time <= 30) g *= 2;
    if (k.human) {
      if (k.feverT > 0) g *= 2;
      k.combo++; k.comboT = 1.8; k.best = Math.max(k.best, k.combo);
      if (v.gold) k.gk++;
      if (k.feverT <= 0) { k.fever += v.gold ? 30 : v.hero ? 8 : .9; if (k.fever >= 100) { k.fever = 0; k.feverT = 7; k.fc++; ev(['v', k.id]) } }
      if (COMBO_MSG[k.combo]) ev(['m', k.id, k.combo]);
    }
  }
  ev(['d', v.x | 0, v.y | 0, v.p, Math.round(v.r), big ? 1 : 0, v.gold ? 1 : 0, k ? killer : -1, g]);
  if (!k) return;
  k.kills += g;
  k.pts += g * 1.3 * (has(killer, 'altar') ? 2 : 1) * (G.lows.includes(killer) ? 1.25 : 1);
  // 킹슬라임: 점수가 아니라 실제 처치 수 기준. 간격 30→45→60…, 동시에 최대 KMAX마리(꽉 차면 자리가 날 때까지 미룸), 1등은 간격 +50%
  k.kc++;
  if (k.kc >= k.heroNext && aliveKings(k.id) < KMAX) {
    spawn(k, true); k.kingN++;
    k.heroNext = k.kc + Math.round((30 + 15 * k.kingN) * (k.id === G.leader ? 1.5 : 1));
  }
}
