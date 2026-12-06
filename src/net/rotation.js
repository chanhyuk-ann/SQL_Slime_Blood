// ---- 참가자 화면 회전 도우미 ----
// 방장 좌표를 VROT만큼 돌려 내 둥지가 아래쪽에 오게 한다. 보낼 때는 -VROT로 되돌린다.
import { CX, CY } from '../config.js';
import { G } from '../state.js';

export function rv(x, y, a = G.VROT) {
  if (!a) return [x, y];
  const c = Math.cos(a), s = Math.sin(a), dx = x - CX, dy = y - CY;
  return [CX + dx * c - dy * s, CY + dx * s + dy * c];
}

// 이펙트 이벤트 배열 안의 좌표만 회전한 사본을 만든다
export function rotEv(e) {
  const t = e[0], o = e.slice(), r = i => { [o[i], o[i + 1]] = rv(+o[i], +o[i + 1]) };
  if (t === 'd' || t === 'x' || t === 'h' || t === 'i' || t === 'k') r(1);
  else if (t === 'f') { r(1); r(3) }
  else if (t === 't' || t === 'G') r(2);
  else if (t === 'b') for (let i = 1; i + 1 < o.length; i += 2) r(i);
  return o;
}
