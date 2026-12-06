// ---- 강화 비용 · 구매 ----
import { MAXLV } from '../config.js';

export function cost(p, k) { return 5 + p.lv[k] * 5 }
export function buy(p, k) {
  const c = cost(p, k);
  if (p.lv[k] >= MAXLV || p.pts < c) return false;
  p.pts -= c; p.lv[k]++;
  return true;
}
