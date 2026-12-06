// ---- 새 게임 판 만들기 (둥지 6개 · 거점 3개) ----
import { CX, CY, N, PRODS, SHR } from '../config.js';
import { G } from '../state.js';

export function setup() {
  G.P = []; G.U = []; G.FX = []; G.SH = []; G.FL = []; G.FEED = []; G.LB = null; G.LBQ = []; G.PR = []; G.UMAP.clear(); G.UCH = {};
  G.leader = -1; G.rankT = 0; G.lows = []; G.gacha = null; G.time = 0; G.goldT = 15; G.rushSaid = false; G.EVQ = []; G.firstSnap = true;
  G.EMO = [null, null, null, null, null, null]; G.PING = [null, null, null, null, null, null]; G.pingArm = false;
  for (let i = 0; i < N; i++) {
    const a = Math.PI / 2 + i * 2 * Math.PI / N + G.VROT, bx = CX + Math.cos(a) * 390, by = CY + Math.sin(a) * 390, dx = (CX - bx) / 390, dy = (CY - by) / 390;
    const rx = bx + dx * 90, ry = by + dy * 90;
    G.P.push({
      id: i, bx, by, dx, dy, R: [{ x: rx - dy * 40, y: ry + dx * 40 }, { x: rx + dy * 40, y: ry - dx * 40 }], kills: 0, pts: 0, lv: { atk: 0, hp: 0, prod: 0 },
      spawn: 0, heroNext: 30, kc: 0, kingN: 0, ai: 1 + Math.random() * 2, tower: 0, sum: 0, pity: 0, prod: PRODS[Math.floor(Math.random() * 3)], tog: 0,
      human: false, nick: '', combo: 0, comboT: 0, best: 0, fever: 0, feverT: 0, fc: 0, caps: 0, summons: 0, legends: 0, gk: 0,
    });
  }
  G.S = SHR.map((s, i) => {
    const a = Math.PI / 2 + Math.PI / 6 + i * 2 * Math.PI / 3 + Math.PI / 3 + G.VROT;
    return { ...s, x: CX + Math.cos(a) * 215, y: CY + Math.sin(a) * 215, own: -1, cap: -1, prog: 0 };
  });
}
