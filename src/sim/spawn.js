// ---- 유닛 생성 (일반·킹·특수·황금 슬라임) ----
import { TY, CX, CY, GOLD } from '../config.js';
import { G } from '../state.js';
import { ev, spawnFx } from '../fx.js';

export function spawn(p, hero, kind, x, y) {
  const j = () => (Math.random() - .5) * 30, k = hero ? (kind || 'hero') : (kind || p.prod), ty = TY[k];
  const aiBoost = !p.human && G.diff === 2 ? 1.1 : !p.human && G.diff === 0 ? 0.85 : 1;
  const hp = (k === 'rainbow' ? 650 : hero ? 420 : ty.hp * (1 + .22 * p.lv.hp)) * aiBoost;
  const sq = p.tog = 1 - p.tog;
  G.UID = (G.UID + 1) & 4095;
  const u = {
    id: G.UID, p: p.id, ty: k, sq, x: (x ?? p.bx + p.dx * 30) + j(), y: (y ?? p.by + p.dy * 30) + j(), hp, max: hp, r: k === 'rainbow' ? 15 : hero ? 13 : ty.r, spd: ty.spd, sl: 0, pop: .32, ab: Math.random() * 2, cd: Math.random() * .4,
    t: null, rt: 0, hero, fx: p.dx, fy: p.dy, ox: (Math.random() - .5) * 60, oy: (Math.random() - .5) * 60, wob: Math.random() * 6, dead: false, hit: 0,
  };
  G.U.push(u); spawnFx(u);
  if (hero && !kind) ev(['H', p.id]);
}

export function spawnGold() {
  const a = Math.random() * 7, d = Math.random() * 150;
  G.UID = (G.UID + 1) & 4095;
  G.U.push({ id: G.UID, p: GOLD, ty: 'gold', x: CX + Math.cos(a) * d, y: CY + Math.sin(a) * d, hp: 260, max: 260, r: 11, spd: 45, cd: 0, t: null, rt: 0, gold: true, fx: 1, fy: 0, wx: CX, wy: CY, wob: 0, dead: false, hit: 0, sl: 0, pop: .32 });
  ev(['s', '황금 슬라임 출현!', '#ffd700', 1.3, 'gold']);
}
