// ---- 입력: 판 터치(집결 지점) · 버튼 · 초대 링크 ----
import { W, MAXLV } from '../config.js';
import { G } from '../state.js';
import { initAudio, tone } from '../audio.js';
import { buy, cost } from '../sim/economy.js';
import { summon } from '../sim/gacha.js';
import { pushCmd, hostStart, enterRoom, leaveRoom, renameInLobby, genCode } from '../net/room.js';
import { PeerRoom } from '../net/peerRoom.js';
import { $, ui } from './hud.js';
import { merr } from './lobby.js';
import { start } from './end.js';

export function setRally(x, y) {
  const p = G.P[G.ME];
  if (!p) return;
  if (G.sel === 'all') { p.R[0] = { x: x - 35, y }; p.R[1] = { x: x + 35, y } } else p.R[+G.sel] = { x, y };
  G.ripple = { x, y, l: .5 };
  pushCmd();
}

export function bindInput(cv) {
  cv.addEventListener('pointerdown', e => {
    if (!G.running || !G.P[G.ME]) return;
    initAudio();
    const r = cv.getBoundingClientRect();
    setRally((e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * W);
    tone(660, .05, 'triangle', .04);
  });
  for (const id of ['sAll', 'sA', 'sB']) $(id).onclick = e => { G.sel = e.currentTarget.dataset.s; for (const x of ['sAll', 'sA', 'sB']) $(x).classList.toggle('sel', x === id); tone(520, .04, 'triangle', .04) };
  $('prod').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    for (const x of $('prod').children) x.classList.toggle('sel', x === b);
    if (G.P[G.ME]) G.P[G.ME].prod = b.dataset.t;
    G.cmd.prod = b.dataset.t; pushCmd(); ui(); tone(740, .05, 'triangle', .05);
  };
  $('uS').onclick = summon;
  const BK = { atk: 'ba', hp: 'bh', prod: 'bp' };
  for (const id of ['uA', 'uH', 'uP']) $(id).onclick = e => {
    const k = e.currentTarget.dataset.k, me = G.P[G.ME];
    if (!G.running || !me) return;
    if (G.MODE === 'client') {
      if (me.lv[k] >= MAXLV || me.pts < cost(me, k)) return;
      G.cmd[BK[k]]++; me.pts -= cost(me, k); me.lv[k]++; pushCmd(); ui();
      tone(988, .08, 'square', .06); setTimeout(() => tone(1319, .12, 'square', .06), 70);
      return;
    }
    if (buy(me, k)) { ui(); tone(988, .08, 'square', .06); setTimeout(() => tone(1319, .12, 'square', .06), 70) }
  };
  $('diff').onclick = e => { const b = e.target.closest('button'); if (!b) return; G.diff = +b.dataset.d; for (const x of $('diff').children) x.classList.toggle('on', x === b) };
  $('go').onclick = start;
  $('again').onclick = () => { if (G.MODE === 'host') hostStart(); else start() };
  $('lnickok').onclick = renameInLobby;
  $('lnick').onkeydown = e => { if (e.key === 'Enter') renameInLobby() };
  $('endleave').onclick = leaveRoom; $('lleave').onclick = leaveRoom; $('lgo').onclick = hostStart;
  $('mkRoom').onclick = () => enterRoom(genCode(), true);
  $('joinRoom').onclick = () => enterRoom(($('code').value || '').trim().toUpperCase(), false);
  $('linv').onclick = async () => {
    const u = location.origin + location.pathname + '?room=' + G.LCODE, info = t => { $('linfo').textContent = t };
    if (navigator.share) { try { await navigator.share({ title: '슬라임 블러드', text: '슬라임 블러드 같이 하자! 방 코드 ' + G.LCODE, url: u }); return } catch (e) { if (e && e.name === 'AbortError') return } }
    try { await navigator.clipboard.writeText(u); info('초대 링크를 복사했어요') } catch (e) { info('복사가 안 돼요. 이 주소를 직접 보내 주세요: ' + u) }
  };
  addEventListener('pagehide', () => { if (G.NR && G.ROOM === PeerRoom) G.NR.leave() });
  try { const n = localStorage.getItem('sb-nick'); if (n) $('nick').value = n } catch (e) {}
}

// 초대 링크(?room=XXXX)로 열면 PeerJS가 로드되는 대로 그 방 대기실에 바로 들어간다. 실패하면 코드가 채워진 시작 화면에 남는다.
export function autoJoin(peerReady) {
  let q = null;
  try { q = new URLSearchParams(location.search).get('room') } catch (e) {}
  if (!(q && /^[A-Za-z0-9]{4}$/.test(q))) return;
  q = q.toUpperCase();
  $('code').value = q; $('joinRoom').classList.add('hot'); merr('초대받은 방 ' + q + '에 들어가는 중…');
  const go = () => { if (!G.NR) enterRoom(q, false) };
  if (window.claude && window.claude.use) go();
  else Promise.race([peerReady, new Promise(r => setTimeout(r, 8000))]).then(go);
}
