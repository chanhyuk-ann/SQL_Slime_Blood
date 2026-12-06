// ---- 모바일 생활주기: 게임 중 화면 꺼짐 방지 · 화면 이탈 시 일시정지(솔로) · 복귀 처리 · 오디오 재개 ----
import { G } from './state.js';
import { say } from './fx.js';
import { initAudio, resumeAudio } from './audio.js';

// 화면 꺼짐 방지 (Screen Wake Lock): 게임 중에만 켜고, 끝나면 놓는다. 화면을 벗어나면 브라우저가 자동으로 놓으므로 복귀 때 다시 잡는다.
let lock = null, asking = false;
export function syncWake() {
  if (!('wakeLock' in navigator)) return;
  if (G.running && !lock && !asking && document.visibilityState === 'visible') {
    asking = true;
    navigator.wakeLock.request('screen').then(l => {
      asking = false; lock = l;
      l.addEventListener('release', () => { if (lock === l) lock = null });
      if (!G.running) syncWake();
    }).catch(() => { asking = false });
  } else if (!G.running && lock) { const l = lock; lock = null; l.release().catch(() => {}) }
}

let resumeT = 0, awayHost = false;
export function bindLifecycle() {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      clearTimeout(resumeT);
      if (G.running && G.MODE === 'solo') G.paused = true;
      awayHost = G.running && G.MODE === 'host';
      return;
    }
    resumeAudio();
    G.resync = true; // 복귀 첫 프레임은 dt 0 (오래 멈춘 시간을 한 번에 진행하지 않음)
    if (G.paused) {
      say('일시정지', '#ffd166', 1.2);
      resumeT = setTimeout(() => { G.paused = false; G.resync = true; if (G.running) say('다시 시작!', '#fff', 1) }, 1000);
    }
    // 방장: 방장 화면이 꺼져 있던 동안 모두의 게임이 멈춰 있었음을 알려준다 (새로 보내는 것은 없음)
    if (awayHost && G.running && G.MODE === 'host') say('방장이 화면을 벗어나면 모두 멈춰요', '#e63946', 2);
    awayHost = false;
    // 참가자: 보간을 최신 스냅샷 위치로 바로 맞추고, 끊김 판정은 복귀 시점부터 다시 센다
    if (G.MODE === 'client') {
      for (const u of G.U) { u.x = u.gx; u.y = u.gy }
      G.lastSnap = performance.now();
    }
    syncWake();
  });
  // iOS: 오디오는 사용자 터치 안에서만 시작/재개된다
  for (const t of ['pointerdown', 'touchend']) document.addEventListener(t, initAudio, { passive: true });
  // 판·조작부 길게 누르기 메뉴 막기 (입력칸·초대 링크 문구는 허용)
  document.getElementById('app').addEventListener('contextmenu', e => { if (!e.target.closest('input,.linfo')) e.preventDefault() });
}
