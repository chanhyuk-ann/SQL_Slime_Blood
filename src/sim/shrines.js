// ---- 거점 점령 ----
import { G } from '../state.js';
import { ev } from '../fx.js';
import { near } from './grid.js';

export function shrineStep(dt) {
  G.S.forEach((s, i) => {
    const here = new Set();
    near(s.x, s.y, 60, v => { if (!v.dead && !v.gold && (v.x - s.x) ** 2 + (v.y - s.y) ** 2 < 3600) here.add(v.p) });
    if (here.size === 1) {
      const o = [...here][0];
      if (o !== s.own) {
        if (s.cap !== o) { s.cap = o; s.prog = 0 }
        s.prog += dt / 4;
        if (s.prog >= 1) { const prev = s.own; s.own = o; s.prog = 0; s.cap = -1; G.P[o].caps++; ev(['c', i, o, prev]) }
      }
      else s.prog = 0;
    }
    else if (here.size === 0) s.prog = Math.max(0, s.prog - dt / 6);
  });
}
