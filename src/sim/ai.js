// ---- AI 둥지의 판단 (생산 종류 · 소환 · 강화 · 집결 지점) ----
import { N, CX, CY, COUNTER, PRODS } from '../config.js';
import { G } from '../state.js';
import { near } from './grid.js';
import { buy } from './economy.js';
import { sCost, roll, grant } from './gacha.js';

export function aiThink(p) {
  const P = G.P, U = G.U, S = G.S, diff = G.diff;
  let threat = 0;
  near(p.bx, p.by, 170, v => { if (v.p !== p.id && !v.gold) threat++ });
  const cnt = { sw: 0, sp: 0, tk: 0 };
  for (const u of U) if (u.p !== p.id && cnt[u.ty] != null) cnt[u.ty]++;
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  const smart = diff === 2 ? .8 : diff === 0 ? .35 : .6;
  if (Math.random() < smart) p.prod = COUNTER[top];
  else if (Math.random() < .3) p.prod = PRODS[Math.floor(Math.random() * 3)];
  { const c = sCost(p); if (p.pts >= c && Math.random() < .6) { p.pts -= c; p.summons++; grant(p, roll(p)) } }
  for (let i = 0; i < 3; i++) buy(p, ['atk', 'hp', 'prod'][Math.floor(Math.random() * 3)]);
  const go = (x, y) => { p.R[0] = { x, y }; p.R[1] = { x, y } };
  if (threat > 7) { go(p.bx + p.dx * 70, p.by + p.dy * 70); p.ai = 2; return }
  const g = U.find(u => u.gold);
  if (g && Math.random() < .5) { go(g.x, g.y); p.ai = 2.5; return }
  const r = Math.random(), aggr = diff === 2 ? .4 : diff === 0 ? .2 : .3;
  if (r < .3) { const s = S.filter(s => s.own !== p.id); const t = s[Math.floor(Math.random() * s.length)] || S[0]; go(t.x, t.y) }
  else if (r < .55) go(CX + (Math.random() - .5) * 120, CY + (Math.random() - .5) * 120);
  else if (r < .55 + aggr) { const o = G.leader >= 0 && G.leader !== p.id && Math.random() < .6 ? P[G.leader] : P[(p.id + 1 + Math.floor(Math.random() * (N - 1))) % N]; go(o.bx + o.dx * 150, o.by + o.dy * 150) }
  else go(p.bx + p.dx * 110, p.by + p.dy * 110);
  p.ai = 4 + Math.random() * 4;
}
