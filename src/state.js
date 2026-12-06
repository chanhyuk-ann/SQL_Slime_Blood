// ---- 공유 게임 상태 ----
// 원래 단일 스크립트에 흩어져 있던 let 변수들을 한 객체로 모았다. 모든 모듈이 G.xxx로 읽고 쓴다.
import { CN } from './config.js';

export const G = {
  // 모드: solo | host | client
  MODE: 'solo', ME: 0, ROOM: null, NR: null, myPeer: null, isHost: false, LCODE: '', myNick: '',
  SLOTS: [null, null, null, null, null, null], NICKS: ['', '', '', '', '', ''], LMS: [],
  GID: 0, EVQ: [], seq: 0, netT: 0, lobT: 0, lastSnap: 0, CP: {}, firstSnap: true, UCH: {}, UMAP: new Map(), UID: 0, FV: false,
  cmd: { g: 0, prod: 'sw', ba: 0, bh: 0, bp: 0, sm: 0 },
  FEED: [],
  // 전설 소환 배너 (지금 보이는 것 · 대기 줄) · 저화질 여부 (렌더러가 설정)
  LB: null, LBQ: [], LQ: false,
  // 이모티콘 말풍선 · 핑 (플레이어 번호별 1개씩, 없으면 null) · 핑 찍기 대기 중
  EMO: [null, null, null, null, null, null], PING: [null, null, null, null, null, null], pingArm: false,
  // 참가자 화면 회전: 내 둥지가 항상 아래쪽에 오도록 방장 좌표를 VROT만큼 돌려서 그린다 (방장·솔로는 0번 자리라 이미 아래쪽)
  VROT: 0,
  P: [], U: [], FX: [], SH: [], FL: [], PR: [], S: [],
  time: 0, running: false, last: 0, scale: 1, diff: 1, ripple: null, sel: 'all',
  leadR: 1, leader: -1, rankT: 0, lows: [], gacha: null, shake: 0, goldT: 15,
  toast: '', toastT: 0, toastC: '#ffd166', rushSaid: false, sndT: 0,
  uiT: 0, lobbyD: null,
  paused: false, resync: false, // 솔로 화면 이탈 일시정지 · 복귀 첫 프레임 dt 0
  capBonus: 0, // 디버그 스트레스 모드에서만 0보다 큼 (둥지별 최대 병력 증가)
};

export const nm = i => i === G.ME ? '나' : (G.P[i] && G.P[i].nick) || CN[i] || '?';
export const has = (pid, k) => G.S.some(s => s.k === k && s.own === pid);
