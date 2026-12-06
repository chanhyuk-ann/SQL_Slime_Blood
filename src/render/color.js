// ---- CSS 색 문자열 → 숫자 (캐시) ----
// '#rgb' '#rrggbb' '#rrggbbaa' 'rgb(a)(…)' 'hsl(a)(…)' 를 {rgb, bgr, a} 로 바꾼다. 매 프레임 같은 문자열을 다시 파싱하지 않도록 Map에 담아 둔다.
const cache = new Map();

function hsl2rgb(h, s, l) {
  h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100;
  const q = l < .5 ? l * (1 + s) : l + s - l * s, p = 2 * l - q;
  const f = t => { t = (t + 1) % 1; return t < 1 / 6 ? p + (q - p) * 6 * t : t < .5 ? q : t < 2 / 3 ? p + (q - p) * (2 / 3 - t) * 6 : p };
  return [Math.round(f(h + 1 / 3) * 255), Math.round(f(h) * 255), Math.round(f(h - 1 / 3) * 255)];
}

function parse(s) {
  let r = 255, g = 255, b = 255, a = 1;
  if (s[0] === '#') {
    let h = s.slice(1);
    if (h.length === 3 || h.length === 4) h = h.split('').map(c => c + c).join('');
    r = parseInt(h.slice(0, 2), 16); g = parseInt(h.slice(2, 4), 16); b = parseInt(h.slice(4, 6), 16);
    if (h.length === 8) a = parseInt(h.slice(6, 8), 16) / 255;
  } else {
    const m = s.match(/^(rgba?|hsla?)\(([^)]*)\)/);
    if (m) {
      const v = m[2].split(',').map(x => parseFloat(x));
      if (m[1][0] === 'r') { [r, g, b] = v; if (v.length > 3) a = v[3] }
      else { [r, g, b] = hsl2rgb(v[0], v[1], v[2]); if (v.length > 3) a = v[3] }
    }
  }
  const rgb = (r << 16) | (g << 8) | b;
  return { rgb, bgr: (b << 16) | (g << 8) | r, a };
}

export function col(s) {
  let c = cache.get(s);
  if (!c) { c = parse(s); if (cache.size > 4000) cache.clear(); cache.set(s, c) }
  return c;
}

// 무지개 색: 정수 hue별 미리 계산
const HUE62 = [];
for (let h = 0; h < 360; h++) { HUE62.push(col(`hsl(${h},90%,62%)`)) }
export const hue62 = h => HUE62[(h | 0) % 360];
export const hue60a = h => col(`hsla(${h | 0},90%,60%,.5)`);
