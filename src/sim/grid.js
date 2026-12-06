// ---- 공간 격자 (근처 유닛 찾기) ----
import { CELL, GN } from '../config.js';
import { G } from '../state.js';

// 격자 칸 배열은 재사용한다 (매 프레임 새 배열을 만들지 않음). 칸 순서·유닛 순서는 원래와 같다.
const cells = new Array(GN * GN);
for (let i = 0; i < cells.length; i++) cells[i] = [];

export function buildGrid() {
  for (let i = 0; i < cells.length; i++) cells[i].length = 0;
  for (const u of G.U) {
    if (u.dead) continue;
    const gx = Math.max(0, Math.min(GN - 1, u.x / CELL | 0)), gy = Math.max(0, Math.min(GN - 1, u.y / CELL | 0));
    cells[gy * GN + gx].push(u);
  }
}

export function near(x, y, r, fn) {
  const x0 = Math.max(0, (x - r) / CELL | 0), x1 = Math.min(GN - 1, (x + r) / CELL | 0), y0 = Math.max(0, (y - r) / CELL | 0), y1 = Math.min(GN - 1, (y + r) / CELL | 0);
  for (let gy = y0; gy <= y1; gy++) for (let gx = x0; gx <= x1; gx++) { const c = cells[gy * GN + gx]; for (let i = 0; i < c.length; i++) fn(c[i]) }
}

export function nearestEnemy(x, y, pid, r, pref) {
  let best = null, bd = r * r;
  near(x, y, r, v => {
    if (v.p === pid || v.dead) return;
    let d = (v.x - x) ** 2 + (v.y - y) ** 2;
    if (v.gold) d *= .5;
    if (pref && v.ty === pref) d *= .45;
    if (d < bd) { bd = d; best = v }
  });
  return best;
}
