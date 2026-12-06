// ---- DOM HUD: 타이머 · 순위 · 점수판 이름표 · 강화/소환 버튼 · 피버 게이지 ----
import { GAME, N, COL, CN, TY, MAXLV } from '../config.js';
import { G, nm } from '../state.js';
import { cost } from '../sim/economy.js';
import { sCost } from '../sim/gacha.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function popKill() { const m = $('mk'); m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop') }

// 전설 소환 배너 (판 위 DOM, 터치는 통과) · 화면 가장자리 무지개 섬광
export function showLegendBanner(b, lo) {
  const el = $('lban'), fx = $('legfx');
  const c = COL[b.id] || '#fff', n = parseInt(c.slice(1), 16), lum = .299 * (n >> 16) + .587 * (n >> 8 & 255) + .114 * (n & 255);
  el.style.setProperty('--pc', c); el.classList.toggle('lt', lum > 150); // 밝은 팀 색(노랑)은 이름을 검은 글씨로
  el.querySelector('.lb-who b').textContent = b.who;
  el.querySelector('.lb-name').textContent = b.n;
  el.classList.toggle('lo', !!lo); fx.classList.toggle('lo', !!lo);
  el.hidden = false;
  for (const e of [el, fx]) { e.classList.remove('on'); void e.offsetWidth; e.classList.add('on') }
}
export function hideLegendBanner() { const el = $('lban'); el.hidden = true; el.classList.remove('on'); $('legfx').classList.remove('on') }

export function pingTag(ms, lb) {
  if (ms == null) return '';
  const c = ms < 0 ? '#e63946' : ms < 100 ? '#3ddc84' : ms < 250 ? '#ffd166' : '#e63946';
  return `<small class="png" style="color:${c}">● ${lb || (ms < 0 ? '끊김' : (ms | 0) + 'ms')}</small>`;
}

// 이모티콘 버튼 · 팝업 · 핑 대기 표시 (게임 중이고 내 둥지가 있을 때만)
export function syncEmo(open) {
  const on = G.running && !!G.P[G.ME], pop = $('emop');
  if (open != null) pop.hidden = !open;
  if (!on) { pop.hidden = true; G.pingArm = false }
  if (pop.hidden) G.pingArm = false;
  $('emo').hidden = !on;
  $('emo').classList.toggle('on', !pop.hidden);
  $('emo').setAttribute('aria-expanded', pop.hidden ? 'false' : 'true');
  $('epg').classList.toggle('on', G.pingArm);
  $('phint').hidden = !G.pingArm;
}

export function ui() {
  const P = G.P, ME = G.ME, MODE = G.MODE, NR = G.NR;
  const rem = Math.max(0, GAME - G.time), m = rem / 60 | 0, s = rem % 60 | 0;
  $('tm').textContent = m + ':' + String(s).padStart(2, '0');
  $('tm').classList.toggle('low', rem <= 30 && G.running);
  syncEmo();
  if (!P.length) return;
  $('net').innerHTML = MODE === 'solo' || !NR || !NR.rtt ? '' : MODE === 'host' ? pingTag(0, '방장') : pingTag(performance.now() - G.lastSnap > 2500 ? -1 : G.LMS[ME]);
  const me = P[ME], rank = [...P].sort((a, b) => b.kills - a.kills);
  $('sb').innerHTML = P.map(p => `<div class="chip${p === rank[0] && p.kills > 0 ? ' lead' : ''}${p.id === ME ? ' me' : ''}"><b class="cn"><i style="background:${COL[p.id]}"></i><span>${esc((p.id === ME ? '나' : MODE === 'solo' ? CN[p.id] : p.human ? nm(p.id) : 'AI').slice(0, 3))}</span></b>${p.kills}<em>${TY[p.prod].n}</em></div>`).join('');
  if (!me) { $('mk').textContent = '-'; $('pt').textContent = '-'; $('rk').textContent = '관전 중'; return }
  $('mk').textContent = me.kills; $('pt').textContent = Math.floor(me.pts);
  $('rk').textContent = (rank.indexOf(me) + 1) + '위 / ' + N;
  let a = 0, b = 0;
  for (const u of G.U) if (u.p === ME && !u.gold) u.sq ? b++ : a++;
  $('nA').textContent = a + '마리'; $('nB').textContent = b + '마리';
  [['uA', 'atk', '공격'], ['uH', 'hp', '체력'], ['uP', 'prod', '생산']].forEach(([id, k, n]) => {
    const b = $(id), lv = me.lv[k], c = cost(me, k), max = lv >= MAXLV;
    b.innerHTML = `${n}<small>Lv${lv} · ${max ? 'MAX' : c + 'P'}</small>`;
    b.disabled = max || me.pts < c || !G.running; b.classList.toggle('ok', !b.disabled);
  });
  { const b = $('uS'), c = sCost(me); b.innerHTML = `소환<small>${c}P · 전설 ${10 - me.pity}</small>`; b.disabled = !!G.gacha || me.pts < c || !G.running; b.classList.toggle('ok', !b.disabled) }
}

export function fastUi() {
  const me = G.P[G.ME];
  $('fvi').style.width = (me ? me.fever : 0) + '%';
  $('fv').classList.toggle('on', G.FV);
}
