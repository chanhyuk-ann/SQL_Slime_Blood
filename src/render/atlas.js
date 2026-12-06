// ---- 텍스처 아틀라스 ----
// 시작할 때 Canvas 2D로 모든 슬라임 레이어·파티클 모양을 한 장의 아틀라스에 그린다.
// 유닛·파티클은 전부 이 한 TextureSource를 쓰므로 ParticleContainer 하나당 드로우 콜 1번으로 묶인다.
// 몸통은 흰색(아랫면은 회색)으로 그려 두고 팀 색으로 tint 한다 → 색마다 텍스처를 만들 필요가 없다.
import { CanvasSource, Texture, Rectangle } from 'pixi.js';
import { TY } from '../config.js';
import { paintSlime, unitR } from './slimeArt.js';

export const RES = 2; // 아틀라스 픽셀 / 월드 단위
export const SLIME_TYPES = ['sw', 'sp', 'tk', 'bomb', 'heal', 'thorn', 'split', 'ice', 'vamp', 'ghost', 'bolt', 'dragon', 'blackhole', 'hero', 'rainbow', 'gold'];
// 날개 펄럭임·유령 꼬리·폭탄 심지처럼 시간에 따라 변하는 부분은 몇 프레임만 미리 그린다
export const WING_FRAMES = 4;

const BODY_C = '#fff', BODY_K = '#808080';

export function buildAtlas() {
  const items = [];
  const add = (key, half, paint, hy) => items.push({ key, hw: half, hh: hy || half, paint });
  for (const T of SLIME_TYPES) {
    const r = unitR(T) * 1.35, H = 2.05 * r + 4, sp = TY[T] && TY[T].sp;
    const nf = T === 'dragon' || T === 'vamp' || T === 'ghost' ? WING_FRAMES : 1;
    for (let f = 0; f < nf; f++) {
      const fl = Math.sin(f / nf * Math.PI * 2);
      add(`${T}:body:${f}`, H, ctx => paintSlime(ctx, T, r, { c: BODY_C, k: BODY_K, time: f / nf * Math.PI * 2 / 8, fl, vampWing: '#2a2a2a' }, { body: 1 }));
    }
    if (T === 'bomb') add(`${T}:team`, r + 2, ctx => paintSlime(ctx, T, r, { c: BODY_C, k: BODY_K, team: '#fff' }, { team: 1 }));
    add(`${T}:slow`, H, ctx => paintSlime(ctx, T, r, { c: BODY_C, k: BODY_K, time: 0 }, { slow: 1 }));
    const nd = T === 'bomb' || T === 'blackhole' ? 2 : 1;
    for (let f = 0; f < nd; f++) add(`${T}:detail:${f}`, H, ctx => paintSlime(ctx, T, r, { c: BODY_C, k: BODY_K, time: f ? .2 : .07, noLighter: false }, { detail: 1 }));
    const EH = r * 1.1 + 3;
    add(`${T}:eyes`, EH, ctx => paintSlime(ctx, T, r, { c: BODY_C, k: BODY_K, brow: 'rgba(0,0,0,.55)' }, { eyes: 1 }));
    add(`${T}:pupils`, EH, ctx => paintSlime(ctx, T, r, { c: BODY_C, k: BODY_K }, { pupils: 1 }));
    // 고화질 전용 레이어: 몸통 음영 · 반짝이는 눈동자
    add(`${T}:shade`, H, ctx => paintSlime(ctx, T, r, { c: BODY_C, k: BODY_K, time: 0 }, { shade: 1 }));
    add(`${T}:pupilsG`, EH, ctx => paintSlime(ctx, T, r, { c: BODY_C, k: BODY_K, gloss: 1 }, { pupils: 1 }));
    add(`${T}:eyesLod`, EH, ctx => paintSlime(ctx, T, r, { c: BODY_C, k: BODY_K, brow: 'rgba(0,0,0,.55)' }, { eyes: 1, pupils: 1 }));
    if (sp) add(`${T}:spring`, r * 1.3 + 3, ctx => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.2, r * .4, 0, 0, 7); ctx.stroke() }, r * .5 + 3);
    if (T === 'blackhole') {
      const RH = r * 2.1 + 3;
      add('bh:rings', RH, ctx => { for (const i of [0, 2]) { ctx.strokeStyle = 'rgba(179,136,255,.7)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, r * (1.5 + i * .25), r * (.45 + i * .08), i * .6, 0, 7); ctx.stroke() } });
      add('bh:ring1', RH, ctx => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(0, 0, r * 1.75, r * .53, .6, 0, 7); ctx.stroke() });
    }
  }
  // 공용 모양
  add('circle', 33, ctx => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 32, 0, 7); ctx.fill() });
  add('dot', 4.5, ctx => { ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill() });
  add('star', 17, ctx => { const q = 16; ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.moveTo(0, -q); ctx.lineTo(q * .25, -q * .25); ctx.lineTo(q, 0); ctx.lineTo(q * .25, q * .25); ctx.lineTo(0, q); ctx.lineTo(-q * .25, q * .25); ctx.lineTo(-q, 0); ctx.lineTo(-q * .25, -q * .25); ctx.fill() });
  add('glow', 32, ctx => { const g = ctx.createRadialGradient(0, 0, 32 * .3 / 2.4, 0, 0, 32); g.addColorStop(0, '#fff'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 32, 0, 7); ctx.fill() });
  add('beam', 4, ctx => { const g = ctx.createLinearGradient(0, -32, 0, 32); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, '#fff'); ctx.fillStyle = g; ctx.fillRect(-4, -32, 8, 64) }, 32);
  // 고화질: 부드러운 그림자 · 충격파 고리 · 가장자리 빛
  add('shadowSoft', 33, ctx => { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 32); g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(.55, 'rgba(0,0,0,.75)'); g.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 32, 0, 7); ctx.fill() });
  add('softRing', 64, ctx => { const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 63); g.addColorStop(.72, 'rgba(255,255,255,0)'); g.addColorStop(.9, 'rgba(255,255,255,.9)'); g.addColorStop(.95, 'rgba(255,255,255,.6)'); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 63, 0, 7); ctx.fill() });
  add('pixel', 2, ctx => { ctx.fillStyle = '#fff'; ctx.fillRect(-2, -2, 4, 4) });
  for (const R of RINGS) add('ring' + R, R + 3, ctx => { ctx.strokeStyle = '#fff'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(0, 0, R, 0, 7); ctx.stroke() });

  // 선반(shelf) 방식으로 배치 (큰 것부터)
  items.sort((a, b) => b.hh - a.hh);
  let size = 2048, placed;
  for (;;) {
    placed = pack(items, size);
    if (placed) break;
    size *= 2;
    if (size > 8192) throw new Error('atlas overflow');
  }
  const cv = document.createElement('canvas');
  cv.width = size; cv.height = size;
  const ctx = cv.getContext('2d');
  for (const it of items) {
    ctx.save();
    ctx.translate(it.x + it.w / 2, it.y + it.h / 2);
    ctx.scale(RES, RES);
    it.paint(ctx);
    ctx.restore();
  }
  const source = new CanvasSource({ resource: cv, resolution: RES });
  source.scaleMode = 'linear';
  const tex = {};
  for (const it of items) {
    const t = new Texture({ source, frame: new Rectangle(it.x / RES, it.y / RES, it.w / RES, it.h / RES) });
    tex[it.key] = t;
  }
  return { tex, source, size, canvas: cv };
}
export const RINGS = [10, 24, 60, 150];

function pack(items, size) {
  let x = 1, y = 1, shelf = 0;
  for (const it of items) {
    it.w = Math.ceil(it.hw * 2 * RES) + 2; it.h = Math.ceil(it.hh * 2 * RES) + 2;
    if (x + it.w > size) { x = 1; y += shelf + 1; shelf = 0 }
    if (y + it.h > size) return false;
    it.x = x; it.y = y; x += it.w + 1; shelf = Math.max(shelf, it.h);
  }
  return true;
}
