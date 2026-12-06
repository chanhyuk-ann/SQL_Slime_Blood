// ---- DOM: 대기실 목록 · 오류 문구 ----
import { COL, CN } from '../config.js';
import { G } from '../state.js';
import { $, esc, pingTag } from './hud.js';

export function merr(t) { $('merr').textContent = t }

export function renderLobby() {
  if ($('lobby').hidden) return;
  const NR = G.NR;
  const hostHere = G.isHost || (NR && (() => { try { return NR.peers().some(p => p.presence && p.presence.host) } catch (e) { return false } })());
  $('lslots').innerHTML = G.SLOTS.map((s, i) => {
    const mine = s && s === G.myPeer;
    return `<li class="${mine ? 'me' : ''}"><i style="width:12px;height:12px;border-radius:50%;background:${COL[i]}"></i>${s ? esc(G.NICKS[i] || '…') : '<span style="color:var(--dim)">AI</span>'}${i === 0 && s ? ' <small style="color:var(--gold)">방장</small>' : ''}${s ? pingTag(G.LMS[i]) : ''}${mine ? ' <small>(나)</small>' : ''}<span>${CN[i]}</span></li>`;
  }).join('');
  $('lhost').hidden = !G.isHost; $('lwait').hidden = G.isHost;
  $('lwait').textContent = hostHere ? '방장이 시작하기를 기다리는 중…' : '방장을 기다리는 중… (방 코드를 확인하세요)';
}
