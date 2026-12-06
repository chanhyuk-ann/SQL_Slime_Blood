// ---- 멀티플레이: 방 선택 · 대기실 · 방장/참가자 흐름 · 입력 전달 ----
import { N, W, PRODS, EMO } from '../config.js';
import { G } from '../state.js';
import { ev, say } from '../fx.js';
import { initAudio, tone } from '../audio.js';
import { setup } from '../sim/setup.js';
import { buy } from '../sim/economy.js';
import { remoteSummon } from '../sim/gacha.js';
import { PeerRoom, loadPeer } from './peerRoom.js';
import { rv } from './rotation.js';
import { applyMeta, onUnits } from './snapshot.js';
import { $, ui } from '../ui/hud.js';
import { merr, renderLobby } from '../ui/lobby.js';
import { beginLocal } from '../ui/end.js';

export function joinErr(c) {
  return c === 'peer-unavailable' ? '방을 찾을 수 없어요. 방 코드를 확인하세요' : c === 'unavailable-id' ? '방 코드가 겹쳐요. 다시 시도해 주세요' : c === 'network' ? '서버 연결 실패, 잠시 후 다시 시도해 주세요' :
    c === 'timeout' ? '네트워크 연결이 막혔어요. 와이파이로 바꾸거나 방장과 같은 네트워크에서 시도해 보세요' : c === 'browser-incompatible' ? '이 브라우저는 실시간 연결(WebRTC)을 지원하지 않아요' : '방에 들어갈 수 없어요 (' + (c || '오류') + ')';
}

export function slotMs() { return G.SLOTS.map((s, i) => i > 0 && s && G.NR && G.NR.rtt ? G.NR.rtt(s) : null) }

// claude.ai artifact 안이면 room, 아니면 PeerJS 어댑터 (PeerJS 청크를 못 불러오면 null)
export async function getRoom() {
  if (G.ROOM) return G.ROOM;
  try { G.ROOM = window.claude && window.claude.use ? await window.claude.use('room') : (await loadPeer()) ? PeerRoom : null } catch (e) { G.ROOM = null }
  return G.ROOM;
}

export function genCode() { const A = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; return s }

export async function enterRoom(code, host) {
  initAudio(); merr('');
  G.myNick = ($('nick').value || '').trim().slice(0, 8) || ('플레이어' + Math.floor(Math.random() * 90 + 10));
  if (!/^[A-Za-z0-9]{4}$/.test(code)) { merr('방 코드는 4자리예요'); return }
  $('mkRoom').disabled = $('joinRoom').disabled = true; merr('연결 중…');
  const r = await getRoom();
  if (!r) {
    $('mkRoom').disabled = $('joinRoom').disabled = false;
    merr(window.claude ? '멀티플레이에 연결할 수 없어요. claude.ai에 로그인한 상태로, 초대받은 계정으로 이 페이지를 열어주세요.' : '멀티플레이 모듈을 불러오지 못했어요. 인터넷 연결을 확인하고 새로고침해 주세요. (혼자 하기는 그대로 할 수 있어요)');
    return;
  }
  for (let k = 0; ; k++) {
    try { G.NR = await (r === PeerRoom ? r.join('sb-' + code.toLowerCase(), host) : r.join('sb-' + code.toLowerCase())); break }
    catch (e) {
      const c = e && (e.code || e.type);
      if (host && c === 'unavailable-id' && k < 3) { code = genCode(); continue }
      $('mkRoom').disabled = $('joinRoom').disabled = false; merr(joinErr(c)); return;
    }
  }
  const NR = G.NR;
  $('mkRoom').disabled = $('joinRoom').disabled = false; merr(''); $('joinRoom').classList.remove('hot');
  G.isHost = host; G.LCODE = code.toUpperCase(); G.myPeer = null; G.SLOTS = [null, null, null, null, null, null]; G.NICKS = ['', '', '', '', '', '']; G.CP = {}; G.LMS = [];
  $('linv').hidden = r !== PeerRoom; $('linfo').textContent = '';
  try { localStorage.setItem('sb-nick', G.myNick) } catch (e) {}
  NR.presence({ nick: G.myNick, host: host ? 1 : 0 }).catch(() => {});
  NR.onPeers(onPeersChange, () => {});
  NR.on('lobby', m => { if (!G.isHost && !m.isMe) onLobby(m.data) });
  NR.on('go', m => { if (!G.isHost && !m.isMe) onGo(m.data) });
  NR.on('st', m => { if (G.MODE === 'client' && !m.isMe) applyMeta(m.data) });
  NR.on('su', m => { if (G.MODE === 'client' && !m.isMe) onUnits(m.data) });
  $('start').hidden = true; $('lobby').hidden = false; $('lcode').textContent = G.LCODE; $('lnick').value = G.myNick;
  renderLobby();
}

function onPeersChange(ch) {
  const SLOTS = G.SLOTS, NICKS = G.NICKS;
  if (!G.myPeer) { const m = ch.peers.find(p => p.isMe && p.sameTab); if (m) { G.myPeer = m.peer; if (G.isHost) { SLOTS[0] = G.myPeer; NICKS[0] = G.myNick } } }
  if (G.isHost) {
    const live = new Set(ch.peers.map(p => p.peer));
    for (let i = 1; i < N; i++) if (SLOTS[i] && !live.has(SLOTS[i])) { if (G.running && G.MODE === 'host' && G.P[i] && G.P[i].human) { G.P[i].human = false; ev(['q', i]) } SLOTS[i] = null; if (!G.running) NICKS[i] = '' }
    for (const p of ch.peers) {
      if (p.peer === G.myPeer || p.kind !== 'viewer') continue;
      const nk = p.presence && p.presence.nick;
      if (typeof nk !== 'string') continue;
      const i = SLOTS.indexOf(p.peer);
      if (i > 0) { if (!G.running) NICKS[i] = nk.slice(0, 8); continue }
      if (G.running) continue;
      const f = SLOTS.findIndex((s, j) => j > 0 && !s);
      if (f > 0) { SLOTS[f] = p.peer; NICKS[f] = nk.slice(0, 8) }
    }
    broadcastLobby();
  }
  renderLobby();
}

export function broadcastLobby() {
  if (!G.isHost || !G.NR) return;
  G.LMS = slotMs();
  G.NR.emit('lobby', { code: G.LCODE, slots: G.SLOTS, nicks: G.NICKS, started: G.running, gid: G.GID, diff: G.diff, ms: G.LMS })
    .catch(e => { if (e && e.code === 'not_permitted') merr(window.claude ? '방장 권한이 없어요. 이 artifact의 편집(또는 참여) 권한이 있는 계정으로 방을 만들어 주세요.' : '방을 만들 수 없어요. 새로고침한 뒤 다시 시도해 주세요.') });
  renderLobby();
}

function onLobby(d) {
  if (!d || !Array.isArray(d.slots) || d.slots.length !== N) return;
  G.lobbyD = d;
  if (Array.isArray(d.ms)) G.LMS = d.ms;
  G.SLOTS = d.slots.map(s => typeof s === 'string' ? s : null);
  G.NICKS = (Array.isArray(d.nicks) ? d.nicks : []).map(s => typeof s === 'string' ? s.slice(0, 8) : '');
  while (G.NICKS.length < N) G.NICKS.push('');
  if (d.started && d.gid && d.gid !== G.GID) onGo(d);
  renderLobby();
}

export function hostStart() {
  if (!G.isHost || !G.NR) return;
  initAudio();
  G.GID = 1 + Math.floor(Math.random() * 1e6); G.MODE = 'host'; G.ME = 0; G.VROT = 0; setup(); G.CP = {};
  G.P.forEach((p, i) => { p.human = !!G.SLOTS[i]; p.nick = G.NICKS[i] || '' });
  G.P[0].human = true; G.P[0].nick = G.myNick;
  G.P[0].prod = document.querySelector('#prod .sel').dataset.t;
  G.NR.emit('go', { gid: G.GID, slots: G.SLOTS, nicks: G.NICKS, diff: G.diff }).catch(() => {});
  beginLocal(); broadcastLobby();
}

function onGo(d) {
  if (!d || !Array.isArray(d.slots)) return;
  G.GID = d.gid | 0; G.diff = [0, 1, 2].includes(d.diff) ? d.diff : 1;
  G.SLOTS = d.slots.map(s => typeof s === 'string' ? s : null); G.NICKS = (d.nicks || []).map(s => typeof s === 'string' ? s.slice(0, 8) : '');
  G.MODE = 'client'; G.ME = G.SLOTS.indexOf(G.myPeer); G.VROT = G.ME > 0 ? -G.ME * 2 * Math.PI / N : 0; setup();
  G.P.forEach((p, i) => { p.human = !!G.SLOTS[i]; p.nick = G.NICKS[i] || '' });
  const pr = document.querySelector('#prod .sel').dataset.t;
  if (G.P[G.ME]) G.P[G.ME].prod = pr;
  G.cmd = { g: G.GID, prod: pr, ba: 0, bh: 0, bp: 0, sm: 0 }; pushCmd();
  G.lastSnap = performance.now(); beginLocal();
  if (G.ME < 0) say('관전 모드', '#a89a88', 1.6);
}

export function pushCmd() {
  if (G.MODE !== 'client' || !G.NR || !G.P[G.ME]) return;
  G.NR.presence({ cmd: { ...G.cmd, R: G.P[G.ME].R.map(r => rv(r.x, r.y, -G.VROT).map(Math.round)) } }).catch(() => {});
}

// 대기실에서 닉네임 바꾸기: 방장은 직접 반영·방송, 참가자는 presence로 방장에게 알림 (게임 중에는 바꾸지 않음)
export function renameInLobby() {
  if (!G.NR || G.running) return;
  const v = ($('lnick').value || '').trim().slice(0, 8);
  if (!v || v === G.myNick) { $('lnick').value = G.myNick; return }
  G.myNick = v; $('nick').value = v;
  try { localStorage.setItem('sb-nick', v) } catch (e) {}
  G.NR.presence({ nick: v, host: G.isHost ? 1 : 0 }).catch(() => {});
  if (G.isHost) { const i = G.SLOTS.indexOf(G.myPeer); if (i >= 0) G.NICKS[i] = v; broadcastLobby() }
  $('lnick').blur(); renderLobby(); tone(740, .05, 'triangle', .05);
}

export function leaveRoom() {
  G.running = false;
  if (G.NR) G.NR.leave().catch(() => {});
  G.NR = null; G.isHost = false; G.MODE = 'solo'; G.ME = 0; G.GID = 0; G.VROT = 0;
  $('lobby').hidden = true; $('end').hidden = true; $('start').hidden = false; setup(); ui();
  try { if (location.search.includes('room=')) history.replaceState(null, '', location.pathname) } catch (e) {}
  $('joinRoom').classList.remove('hot');
}

// 참가자 입력 읽기 (방장)
const clampW = v => Math.max(0, Math.min(W, +v || 0));
export function readInputs() {
  if (G.MODE !== 'host' || !G.NR) return;
  let peers;
  try { peers = G.NR.peers() } catch (e) { return }
  for (const pr of peers) {
    const s = G.SLOTS.indexOf(pr.peer);
    if (s <= 0 || s === G.ME) continue;
    const p = G.P[s];
    if (!p || !p.human) continue;
    const c = pr.presence && pr.presence.cmd;
    if (!c || typeof c !== 'object' || c.g !== G.GID) continue;
    if (Array.isArray(c.R) && c.R.length === 2 && Array.isArray(c.R[0]) && Array.isArray(c.R[1])) p.R = c.R.map(a => ({ x: clampW(a[0]), y: clampW(a[1]) }));
    if (PRODS.includes(c.prod)) p.prod = c.prod;
    const D = G.CP[s] || (G.CP[s] = { ba: 0, bh: 0, bp: 0, sm: 0, em: 0, pg: 0, emT: -1e9, pgT: -1e9 });
    for (const [k, lv] of [['ba', 'atk'], ['bh', 'hp'], ['bp', 'prod']]) { const n = Math.min(Math.floor(+c[k] || 0), D[k] + 5); while (D[k] < n) { D[k]++; buy(p, lv) } }
    { const n = Math.min(Math.floor(+c.sm || 0), D.sm + 2); while (D.sm < n) { D.sm++; remoteSummon(p) } }
    // 이모티콘 · 핑: 번호(n)가 늘었을 때만 1번 처리, 이모티콘 1초·핑 1.5초에 1번까지
    const now = performance.now();
    if (c.em && typeof c.em === 'object' && Math.floor(+c.em.n || 0) > D.em) {
      D.em = Math.floor(+c.em.n);
      const k = c.em.k;
      if (Number.isInteger(k) && k >= 0 && k < EMO.length && now - D.emT >= 1000) { D.emT = now; ev(['E', s, k]) }
    }
    if (c.pg && typeof c.pg === 'object' && Math.floor(+c.pg.n || 0) > D.pg) {
      D.pg = Math.floor(+c.pg.n);
      if (now - D.pgT >= 1500) { D.pgT = now; ev(['G', s, Math.round(clampW(c.pg.x)), Math.round(clampW(c.pg.y))]) }
    }
  }
}
