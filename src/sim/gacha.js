// ---- 소환(가챠): 비용 · 뽑기 · 지급 · 연출 진행 ----
import { GACHA, CX, CY } from '../config.js';
import { G } from '../state.js';
import { ev, spark, legendBanner } from '../fx.js';
import { tone, fanfare, buzz, initAudio } from '../audio.js';
import { spawn } from './spawn.js';
import { pushCmd } from '../net/room.js';
import { ui } from '../ui/hud.js';

export function sCost(p) { return Math.min(45, 12 + p.sum * 5) }

export function roll(p) {
  p.sum++; p.pity++;
  let g;
  if (p.pity >= 10) { const L = GACHA.filter(o => o.r === 3); g = L[Math.floor(Math.random() * L.length)] }
  else { let x = Math.random() * 100; g = GACHA.find(o => (x -= o.w) < 0) || GACHA[0] }
  if (g.r === 3) p.pity = 0;
  return g;
}

export function grant(p, g) {
  for (let i = 0; i < (g.c || 1); i++) spawn(p, g.t === 'rainbow', g.t);
  if (g.r === 3) p.legends++;
  if (g.r >= 1) ev(['ls', p.id, GACHA.indexOf(g)]);
}

export function remoteSummon(p) {
  const c = sCost(p);
  if (p.pts < c) { ev(['g', p.id, -1]); return }
  p.pts -= c;
  const g = roll(p);
  p.summons++; grant(p, g); ev(['g', p.id, GACHA.indexOf(g)]);
}

export function summon() {
  const me = G.P[G.ME];
  if (!G.running || G.gacha || !me || G.ME < 0 || me.pts < sCost(me)) return;
  initAudio();
  if (G.MODE === 'client') { G.cmd.sm++; pushCmd(); G.gacha = { t: 1, g: null, tick: 0, i: 0, rev: 0, wait: 0 }; return }
  me.pts -= sCost(me); me.summons++;
  G.gacha = { t: 1, g: roll(me), tick: 0, i: 0, rev: 0, wait: 0 };
  ui();
}

export function gachaStep(dt) {
  const gacha = G.gacha;
  if (!gacha) return;
  if (!gacha.rev) {
    gacha.t -= dt; gacha.tick -= dt;
    if (gacha.tick <= 0 && gacha.t > 0) { gacha.tick = .05 + (1 - gacha.t) * .12; gacha.i++; tone(500 + gacha.i * 35, .03, 'square', .04) }
    if (gacha.t <= 0) {
      if (!gacha.g) { gacha.wait += dt; gacha.i += dt * 12 | 0; if (gacha.wait > 4) G.gacha = null; return }
      const g = gacha.g;
      gacha.rev = 1.8;
      if (G.MODE !== 'client') grant(G.P[G.ME], g);
      if (g.r === 3) {
        G.shake = 18; fanfare(); setTimeout(fanfare, 350); buzz([60, 40, 140]);
        for (let i = 0; i < 60; i++) G.FX.push({ x: CX, y: CY - 60, vx: (Math.random() - .5) * 600, vy: (Math.random() - .5) * 600, r: 4 + Math.random() * 4, c: 'hsl(' + (i * 37 % 360) + ',90%,60%)', l: 1 });
      }
      else if (g.r === 2) { G.shake = 11; [523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, .14, 'square', .07), i * 60)); buzz([50, 30, 80]); spark(CX, CY - 70, '#c77dff', 40, 600, .9) }
      else if (g.r === 1) { G.shake = 7; [659, 880, 1175].forEach((f, i) => setTimeout(() => tone(f, .14, 'triangle', .08), i * 70)); buzz(60) }
      else tone(880, .12, 'triangle', .07);
    }
  }
  else { gacha.rev -= dt; if (gacha.rev <= 0) { if (gacha.g.r === 3) legendBanner(G.ME, gacha.g.n); G.gacha = null } }
}
