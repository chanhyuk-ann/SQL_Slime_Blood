// ---- 시작점: 화면 크기 · 메인 루프 · 디버그 훅 ----
import './style.css';
import { N, GAME, GACHA } from './config.js';
import { G } from './state.js';
import { ambient, fxStep, feverSparkle, fx } from './fx.js';
import { setup } from './sim/setup.js';
import { step } from './sim/step.js';
import { spawn } from './sim/spawn.js';
import { gachaStep } from './sim/gacha.js';
import { clientStep, sendSnap } from './net/snapshot.js';
import { broadcastLobby } from './net/room.js';
import { loadPeer } from './net/peerRoom.js';
import { rv } from './net/rotation.js';
import { $, ui, fastUi } from './ui/hud.js';
import { bindInput, autoJoin, setRally } from './ui/input.js';
import { start, finish } from './ui/end.js';
import { createRenderer } from './render/pixiRenderer.js';
import { bindLifecycle, syncWake } from './mobile.js';

const cv = $('cv');
let R = null; // 렌더러 (PixiJS 초기화는 비동기)
const perf = { sim: 0, draw: 0, n: 0 };

const params = new URLSearchParams(location.search);
const DEBUG = import.meta.env.DEV || params.has('debug');
const STRESS = DEBUG ? Math.max(0, +params.get('stress') || 0) : 0;
if (STRESS) G.capBonus = Math.ceil(STRESS / N);

// 크기·화면 배율이 실제로 바뀌었을 때만 렌더러 크기를 다시 맞춘다 (회전·주소창 변화로 여러 번 불려도 프레임당 1번)
let rzKey = '', rzQ = 0;
function resize() {
  const st = $('stage');
  const s = Math.min(st.clientWidth, st.clientHeight) - 4, key = s + '@' + devicePixelRatio;
  G.scale = s / 1000;
  if (R && key !== rzKey) { rzKey = key; R.resize(s) }
}
const queueResize = () => { if (!rzQ) rzQ = requestAnimationFrame(() => { rzQ = 0; resize() }) };
new ResizeObserver(queueResize).observe($('stage'));
addEventListener('orientationchange', () => setTimeout(queueResize, 300));
// 화면 배율(devicePixelRatio)이 바뀌면 (줌·다른 모니터) 해상도를 다시 맞춘다
(function watchDpr() {
  try { matchMedia(`(resolution: ${devicePixelRatio}dppx)`).addEventListener('change', () => { queueResize(); watchDpr() }, { once: true }) } catch (e) {}
})();

// 스트레스 모드: 둥지마다 목표 수만큼 유닛을 채운다 (디버그 전용)
function stressFill() {
  if (!STRESS || !G.running || G.MODE === 'client') return;
  const per = Math.ceil(STRESS / N);
  const cnt = new Array(N).fill(0);
  for (const u of G.U) if (u.p < N && !u.hero) cnt[u.p]++;
  for (const p of G.P) for (let k = cnt[p.id]; k < per && k < cnt[p.id] + 40; k++) spawn(p, false);
}

// 게임 중에는 최대 60fps (120Hz 화면에서도 배터리 절약), 메뉴·대기실·결과 화면에서는 약 30fps
let wasRunning = false;
function loop(ts) {
  if (!G.resync && ts - G.last < (G.running ? 1000 / 60 : 1000 / 30) - 2) { requestAnimationFrame(loop); return }
  const raw = (ts - G.last) / 1000 || 0, dt = G.resync ? 0 : Math.min(.05, raw);
  G.last = ts; G.resync = false;
  if (G.running !== wasRunning) { wasRunning = G.running; syncWake() }
  G.FV = !!(G.P[G.ME] && G.P[G.ME].feverT > 0);
  const t0 = performance.now();
  if (G.running && !G.paused) {
    stressFill();
    if (G.MODE === 'client') clientStep(dt); else step(dt);
    if (G.MODE === 'host') { G.netT -= dt; if (G.netT <= 0) { G.netT = .1; sendSnap() } }
    G.uiT -= dt;
    if (G.uiT <= 0) { ui(); G.uiT = .2 }
  }
  if (G.isHost && G.NR) { G.lobT -= dt; if (G.lobT <= 0) { G.lobT = 2; broadcastLobby() } }
  ambient(); gachaStep(dt); fxStep(dt); fastUi(); feverSparkle();
  const t1 = performance.now();
  if (R) R.draw();
  const t2 = performance.now();
  perf.sim += t1 - t0; perf.draw += t2 - t1; perf.n++;
  requestAnimationFrame(loop);
}

bindInput(cv);
bindLifecycle();
const peerReady = loadPeer();
setup(); G.P[0].human = true; resize(); ui();
autoJoin(peerReady);
requestAnimationFrame(loop);

// ---- 화질: 기본은 고화질. 사용자가 버튼으로 바꾼 값(hi/lo)이 저장돼 있으면 그 값 ----
let qPref = null;
try { qPref = localStorage.getItem('sb-q') } catch (e) {}
if (params.get('q') === 'lo' || params.get('q') === 'hi') qPref = params.get('q');
if (qPref !== 'lo' && qPref !== 'hi') qPref = null;
let quality = qPref || 'hi';
const qbtn = $('qbtn');
function showQ() { qbtn.textContent = quality === 'hi' ? '고화질' : '저화질' }
qbtn.onclick = () => {
  quality = quality === 'hi' ? 'lo' : 'hi'; qPref = quality;
  try { localStorage.setItem('sb-q', quality) } catch (e) {}
  if (R) R.setQuality(quality);
  showQ();
};
showQ();

createRenderer(cv, { quality }).then(r => { R = r; rzKey = ''; resize() }).catch(e => {
  const p = document.createElement('p');
  p.className = 'err'; p.style.fontSize = '14px';
  p.textContent = '그래픽(WebGL)을 켤 수 없어 게임 화면을 그릴 수 없어요. 크롬·사파리 최신 버전으로 열거나 브라우저 설정에서 하드웨어 가속을 켜 주세요. (' + ((e && e.message) || '초기화 실패') + ')';
  $('start').querySelector('.card').prepend(p);
});

// 개발·테스트용 훅 (개발 서버 또는 ?debug 일 때만)
if (DEBUG) {
  window.__sb = {
    G, step, fxStep, ambient, gachaStep, setup, start, finish, spawn, fx, rv, setRally, GAME, GACHA, peerReady,
    renderer: () => R,
    perf: () => { const o = { sim: perf.sim / Math.max(1, perf.n), draw: perf.draw / Math.max(1, perf.n), n: perf.n }; perf.sim = perf.draw = perf.n = 0; return o },
    draw: () => R && R.draw(),
    setQuality: q => { quality = q; if (R) R.setQuality(q); showQ() },
  };
}
