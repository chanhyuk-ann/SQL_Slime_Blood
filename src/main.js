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

const cv = $('cv');
let R = null; // 렌더러 (PixiJS 초기화는 비동기)
const perf = { sim: 0, draw: 0, n: 0 };

const params = new URLSearchParams(location.search);
const DEBUG = import.meta.env.DEV || params.has('debug');
const STRESS = DEBUG ? Math.max(0, +params.get('stress') || 0) : 0;
if (STRESS) G.capBonus = Math.ceil(STRESS / N);

function resize() {
  const st = $('stage');
  const s = Math.min(st.clientWidth, st.clientHeight) - 4;
  G.scale = s / 1000;
  if (R) R.resize(s);
}
new ResizeObserver(resize).observe($('stage'));

// 스트레스 모드: 둥지마다 목표 수만큼 유닛을 채운다 (디버그 전용)
function stressFill() {
  if (!STRESS || !G.running || G.MODE === 'client') return;
  const per = Math.ceil(STRESS / N);
  const cnt = new Array(N).fill(0);
  for (const u of G.U) if (u.p < N && !u.hero) cnt[u.p]++;
  for (const p of G.P) for (let k = cnt[p.id]; k < per && k < cnt[p.id] + 40; k++) spawn(p, false);
}

function loop(ts) {
  const raw = (ts - G.last) / 1000 || 0, dt = Math.min(.05, raw);
  G.last = ts;
  autoQuality(Math.min(raw, .2));
  G.FV = !!(G.P[G.ME] && G.P[G.ME].feverT > 0);
  const t0 = performance.now();
  if (G.running) {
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
const peerReady = loadPeer();
setup(); G.P[0].human = true; resize(); ui();
autoJoin(peerReady);
requestAnimationFrame(loop);

// ---- 화질: 저장된 값(hi/lo)이 있으면 그대로, 없으면 자동 (고화질로 시작해서 첫 몇 초 프레임이 느리면 저화질로) ----
let qPref = null;
try { qPref = localStorage.getItem('sb-q') } catch (e) {}
if (params.get('q') === 'lo' || params.get('q') === 'hi') qPref = params.get('q');
const weak = (devicePixelRatio || 1) >= 3 && (navigator.hardwareConcurrency || 8) <= 4;
let quality = qPref || (weak ? 'lo' : 'hi');
const qbtn = $('qbtn');
function showQ() { qbtn.textContent = quality === 'hi' ? '고화질' : '저화질'; qbtn.classList.toggle('auto', !qPref) }
qbtn.onclick = () => {
  quality = quality === 'hi' ? 'lo' : 'hi'; qPref = quality;
  try { localStorage.setItem('sb-q', quality) } catch (e) {}
  if (R) R.setQuality(quality);
  showQ();
};
showQ();
// 자동 모드: 게임 중 첫 4초의 평균 프레임 간격이 22ms(약 45fps)를 넘으면 저화질로
const autoQ = { t: 0, n: 0, done: false };
function autoQuality(dt) {
  if (qPref || autoQ.done || !G.running || quality === 'lo') return;
  autoQ.t += dt; autoQ.n++;
  if (autoQ.t < 4) return;
  autoQ.done = true;
  if (autoQ.t / autoQ.n > .022) { quality = 'lo'; if (R) R.setQuality('lo'); showQ() }
}

createRenderer(cv, { quality }).then(r => { R = r; resize() }).catch(e => { $('merr').textContent = '그래픽 초기화 실패: ' + (e && e.message) });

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
