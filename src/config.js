// ---- 게임 상수 · 유닛 표 · 가챠 표 · 색 · 멀티플레이 연결 설정 ----

// 멀티플레이 연결 설정 (일반 웹 환경: PeerJS WebRTC)
// TURN: 무료 TURN 서비스에서 받은 주소·아이디·비밀번호를 아래 빈칸에 붙여넣으면 자동으로 쓰입니다 (README 참고).
// 이 값은 공개 페이지에 그대로 노출되므로, 제공자가 지원하면 도메인 제한을 걸어 두세요.
export const ICE_SERVERS = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  {
    urls: ['turn:global.relay.metered.ca:80', 'turn:global.relay.metered.ca:80?transport=tcp', 'turn:global.relay.metered.ca:443', 'turns:global.relay.metered.ca:443?transport=tcp'],
    username: '2b98b5d7098a5df14c1372ce',
    credential: 'ZKZ1a6bCG6Rv112+',
  },
].filter(s => s.urls && s.urls.length);

export const W = 1000, CX = 500, CY = 500, ARENA = 480, N = 6, GAME = 180, CAP = 45, MAXLV = 5, GOLD = 6, KMAX = 2;

export const COL = ['#3a86ff', '#e63946', '#ffbe0b', '#2a9d8f', '#9b5de5', '#fb8500', '#ffd700'];
export const DARK = ['#1a3f80', '#7a1520', '#806000', '#14504a', '#4b2a75', '#7a4000', '#9a6a00'];
export const LIGHT = ['#9cc2ff', '#f29aa1', '#ffe08a', '#8fd1c8', '#cdaef2', '#fdc285', '#fff0a0'];
export const CN = ['파랑', '빨강', '노랑', '초록', '보라', '주황'];
// 이모티콘 (번호 = 통신으로 보내는 값, 순서 바꾸지 말 것)
export const EMO = ['🔥', '😂', '😡', '👋', '👍'];
export const EMO_T = 2, PING_T = 2.5; // 이모티콘 말풍선 · 핑 표시 시간(초)

export const TY = {
  sw: { n: '젤리', hp: 32, dmg: 5, cd: .55, spd: 68, r: 6.5, rng: 0, iv: 1 },
  sp: { n: '산성', hp: 22, dmg: 6.5, cd: .85, spd: 55, r: 6, rng: 75, iv: 1.2 },
  tk: { n: '바위', hp: 85, dmg: 7, cd: .9, spd: 42, r: 9.5, rng: 0, iv: 1.8 },
  bomb: { n: '폭탄', hp: 40, dmg: 4, cd: .6, spd: 80, r: 8, rng: 0, sp: 2 },
  heal: { n: '힐러', hp: 60, dmg: 3, cd: .8, spd: 55, r: 8, rng: 60, sp: 2 },
  thorn: { n: '가시', hp: 75, dmg: 5, cd: .6, spd: 58, r: 8.5, rng: 0, sp: 2 },
  split: { n: '분열', hp: 95, dmg: 8, cd: .6, spd: 55, r: 10.5, rng: 0, sp: 2 },
  ice: { n: '얼음', hp: 70, dmg: 5, cd: .7, spd: 52, r: 9, rng: 70, sp: 2 },
  vamp: { n: '흡혈', hp: 85, dmg: 9, cd: .5, spd: 62, r: 9, rng: 0, sp: 2 },
  ghost: { n: '유령', hp: 55, dmg: 10, cd: .6, spd: 76, r: 8.5, rng: 0, sp: 2 },
  bolt: { n: '번개', hp: 75, dmg: 10, cd: 1, spd: 55, r: 9.5, rng: 90, sp: 3 },
  dragon: { n: '드래곤', hp: 180, dmg: 9, cd: .45, spd: 58, r: 12, rng: 28, sp: 3 },
  blackhole: { n: '블랙홀', hp: 520, dmg: 14, cd: .7, spd: 40, r: 14, rng: 0, sp: 5 },
  hero: { n: '킹', spd: 48 },
  rainbow: { n: '무지개', spd: 50 },
};

export const GACHA = [
  { t: 'bomb', w: 18, r: 0, n: '폭탄 슬라임 ×3', c: 3 },
  { t: 'heal', w: 16, r: 0, n: '힐러 슬라임' },
  { t: 'thorn', w: 16, r: 0, n: '가시 슬라임 ×2', c: 2 },
  { t: 'split', w: 8, r: 1, n: '분열 슬라임' },
  { t: 'ice', w: 8, r: 1, n: '얼음 슬라임' },
  { t: 'vamp', w: 7, r: 1, n: '흡혈 슬라임' },
  { t: 'ghost', w: 7, r: 1, n: '유령 슬라임' },
  { t: 'bolt', w: 7, r: 2, n: '번개 슬라임' },
  { t: 'dragon', w: 7, r: 2, n: '드래곤 슬라임' },
  { t: 'rainbow', w: 3, r: 3, n: '무지개 킹' },
  { t: 'blackhole', w: 3, r: 3, n: '블랙홀 슬라임' },
];
export const RAR = ['일반', '★ 희귀 ★', '★★ 영웅 ★★', '★★★ 전설 ★★★'];
export const RARC = ['#f4ede4', '#7ab8ff', '#c77dff', 'rainbow'];

export const MULT = { sw: { sp: 1.8, tk: .6 }, sp: { tk: 1.8, sw: .7 }, tk: { sw: 1.8, sp: .6 } };
export const COUNTER = { sw: 'tk', sp: 'sw', tk: 'sp' };
export const PRODS = ['sw', 'sp', 'tk'];
export const SHR = [{ k: 'spawn', n: '산란장' }, { k: 'war', n: '전쟁북' }, { k: 'altar', n: '제단' }];
export const COMBO_MSG = { 5: '더블 학살', 10: '학살!', 20: '광란!!', 35: '슬라임 지옥!!', 50: '신의 손!!!', 80: '전설!!!!', 120: '멈출 수 없다!!!!!' };

// 스냅샷 유닛 인코딩용 (순서를 바꾸면 통신 호환이 깨짐)
export const TYL = ['sw', 'sp', 'tk', 'hero', 'rainbow', 'gold', 'bomb', 'heal', 'thorn', 'split', 'ice', 'vamp', 'ghost', 'bolt', 'dragon', 'blackhole'];
export const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';

export const CELL = 40, GN = Math.ceil(W / CELL);
