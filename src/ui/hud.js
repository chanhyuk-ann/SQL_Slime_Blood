// ---- DOM HUD: 타이머 · 순위 · 점수판 이름표 · 강화/소환 버튼 · 피버 게이지 ----
import { GAME, N, COL, CN, TY, MAXLV } from '../config.js';
import { G, nm } from '../state.js';
import { cost } from '../sim/economy.js';
import { sCost } from '../sim/gacha.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function popKill() { const m = $('mk'); m.classList.remove('pop'); void m.offsetWidth; m.classList.add('pop') }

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
