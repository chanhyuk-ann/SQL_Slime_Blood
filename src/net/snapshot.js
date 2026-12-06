// ---- 네트워크: 스냅샷 인코딩 · 전송(방장) · 적용(참가자) ----
// 통신 형식은 단일 파일 버전과 완전히 같다 (st / su 토픽, 유닛 1개 = 8글자).
import { N, TY, TYL, B64, PRODS } from '../config.js';
import { G } from '../state.js';
import { fx, spawnFx, say } from '../fx.js';
import { rv, rotEv } from './rotation.js';
import { slotMs } from './room.js';
import { finish } from '../ui/end.js';

export function e24(n) { return B64[(n >> 18) & 63] + B64[(n >> 12) & 63] + B64[(n >> 6) & 63] + B64[n & 63] }
export function d24(s, i) { return (B64.indexOf(s[i]) << 18) | (B64.indexOf(s[i + 1]) << 12) | (B64.indexOf(s[i + 2]) << 6) | B64.indexOf(s[i + 3]) }

export function enc(u) {
  const x = Math.max(0, Math.min(1023, Math.round(u.x * 1.023))), y = Math.max(0, Math.min(1023, Math.round(u.y * 1.023)));
  const t = Math.max(0, TYL.indexOf(u.ty)), h = Math.max(0, Math.min(15, Math.round(u.hp / u.max * 15)));
  return e24((u.id & 4095) * 4096 + x * 4 + (u.sl > 0 ? 2 : 0) + (u.sq ? 1 : 0)) + e24(y * 16384 + u.p * 2048 + t * 128 + h * 8);
}

export function sendSnap() {
  const NR = G.NR;
  if (G.MODE !== 'host' || !NR) return;
  let str = '';
  for (const u of G.U) if (!u.dead) str += enc(u);
  const m = {
    q: ++G.seq, t: +G.time.toFixed(2), r: G.running ? 1 : 0, L: G.leader,
    P: G.P.map(p => [p.kills, Math.floor(p.pts), p.lv.atk, p.lv.hp, p.lv.prod, PRODS.indexOf(p.prod), p.pity, p.sum, p.combo, Math.round(p.comboT * 10), Math.round(p.fever), Math.round(p.feverT * 10), p.best, p.fc, p.caps, p.summons, p.legends, p.gk, p.human ? 1 : 0]),
    S: G.S.map(s => [s.own, s.cap, Math.round(s.prog * 100)]), pr: [].concat(...G.PR.slice(0, 50).map(q => [q.x | 0, q.y | 0])), e: [],
  };
  if (NR.rtt) m.ms = slotMs();
  let budget = 3800 - JSON.stringify(m).length;
  const EVQ = G.EVQ;
  while (EVQ.length) { const z = JSON.stringify(EVQ[0]).length + 1; if (z > budget) break; m.e.push(EVQ.shift()); budget -= z }
  if (EVQ.length > 400) EVQ.splice(0, EVQ.length - 400);
  NR.emit('st', m).catch(() => {});
  const CH = 440 * 8, n = Math.max(1, Math.ceil(str.length / CH));
  for (let i = 0; i < n; i++) NR.emit('su', { q: G.seq, i, n, u: str.slice(i * CH, (i + 1) * CH) }).catch(() => {});
}

export function applyMeta(m) {
  if (!m || typeof m !== 'object' || !Array.isArray(m.P) || m.P.length !== N) return;
  G.time = +m.t || G.time; G.leader = m.L | 0; G.lastSnap = performance.now();
  if (Array.isArray(m.ms)) G.LMS = m.ms;
  G.P.forEach((p, i) => {
    const a = m.P[i];
    if (!Array.isArray(a)) return;
    p.kills = a[0] | 0; p.pts = a[1] | 0; p.lv.atk = a[2] | 0; p.lv.hp = a[3] | 0; p.lv.prod = a[4] | 0;
    if (i !== G.ME) p.prod = PRODS[a[5]] || 'sw';
    p.pity = a[6] | 0; p.sum = a[7] | 0;
    p.combo = a[8] | 0; p.comboT = (a[9] | 0) / 10; p.fever = a[10] | 0; p.feverT = (a[11] | 0) / 10; p.best = a[12] | 0; p.fc = a[13] | 0; p.caps = a[14] | 0; p.summons = a[15] | 0; p.legends = a[16] | 0; p.gk = a[17] | 0; p.human = !!a[18];
  });
  if (Array.isArray(m.S)) G.S.forEach((s, i) => { const a = m.S[i]; if (Array.isArray(a)) { s.own = a[0] | 0; s.cap = a[1] | 0; s.prog = (a[2] | 0) / 100 } });
  G.PR = [];
  if (Array.isArray(m.pr)) for (let i = 0; i + 1 < m.pr.length; i += 2) { const [x, y] = rv(+m.pr[i], +m.pr[i + 1]); G.PR.push({ x, y }) }
  if (Array.isArray(m.e)) for (const e of m.e) { if (Array.isArray(e) && typeof e[0] === 'string') try { fx(rotEv(e)) } catch (_) {} }
  if (!m.r && G.running) finish();
}

export function onUnits(d) {
  if (!d || typeof d.u !== 'string') return;
  const q = d.q | 0, n = Math.min(8, d.n | 0 || 1), UCH = G.UCH, UMAP = G.UMAP;
  const c = UCH[q] || (UCH[q] = { n, p: [] });
  c.p[d.i | 0] = d.u;
  if (c.p.filter(x => x != null).length < c.n) return;
  const str = c.p.join('');
  for (const k in UCH) if (+k <= q) delete UCH[k];
  const seen = new Set();
  for (let i = 0; i + 8 <= str.length; i += 8) {
    const a = d24(str, i), b = d24(str, i + 4);
    if (a < 0 || b < 0) continue;
    const id = a >>> 12, [x, y] = rv(((a >> 2) & 1023) / 1.023, (b >> 14) / 1.023), sl = (a >> 1) & 1, sq = a & 1, p = (b >> 11) & 7, ty = TYL[(b >> 7) & 15] || 'sw', h = (b >> 3) & 15;
    seen.add(id);
    let u = UMAP.get(id);
    if (!u || u.ty !== ty || u.p !== p) {
      u = {
        id, p, ty, x, y, gx: x, gy: y, hp: h, max: 15, r: ty === 'rainbow' ? 15 : ty === 'hero' ? 13 : ty === 'gold' ? 11 : (TY[ty] && TY[ty].r) || 7,
        hero: ty === 'hero' || ty === 'rainbow', gold: ty === 'gold', fx: 0, fy: 1, wob: Math.random() * 6, hit: 0, pop: G.firstSnap ? 0 : .32, sl, sq,
      };
      UMAP.set(id, u);
      if (!G.firstSnap) spawnFx(u);
    }
    else { if (h < u.hp) u.hit = .08; u.gx = x; u.gy = y; u.hp = h; u.sl = sl; u.sq = sq }
  }
  for (const [id] of UMAP) if (!seen.has(id)) UMAP.delete(id);
  G.U = [...UMAP.values()];
  G.firstSnap = false;
}

export function clientStep(dt) {
  G.time += dt;
  const k = 1 - Math.exp(-dt * 12);
  for (const u of G.U) {
    const dx = u.gx - u.x, dy = u.gy - u.y, d = Math.hypot(dx, dy);
    if (d > 80) { u.x = u.gx; u.y = u.gy } else { u.x += dx * k; u.y += dy * k }
    if (d > .6) { u.fx = dx / d; u.fy = dy / d; u.wob += dt * 14 }
    if (u.hit > 0) u.hit -= dt;
    if (u.pop > 0) u.pop -= dt;
  }
  if (G.running && performance.now() - G.lastSnap > 6000) { G.running = false; say('방장과 연결이 끊겼어요', '#e63946', 3); setTimeout(() => finish(true), 800) }
}
