// ---- 1등 견제 · 하위권 보너스 (0.5초마다 순위 갱신) ----
import { G } from '../state.js';
import { ev } from '../fx.js';

export function updateRanks(dt) {
  G.rankT -= dt;
  if (G.rankT > 0) return;
  G.rankT = .5;
  const rk = [...G.P].sort((a, b) => b.kills - a.kills);
  const nl = rk[0].kills >= 15 && rk[0].kills > rk[1].kills ? rk[0].id : -1;
  G.leadR = rk[0].kills / Math.max(1, rk[1].kills);
  if (nl !== G.leader) { ev(['L', nl, G.leader]); G.leader = nl }
  G.lows = rk.slice(-2).map(p => p.id);
}
