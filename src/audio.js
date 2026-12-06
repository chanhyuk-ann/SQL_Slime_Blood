// ---- 효과음 (WebAudio 오실레이터) · 진동 ----
let AC = null;

export function initAudio() {
  if (AC && AC.state === 'running') return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    AC.resume && AC.resume();
  } catch (e) { AC = null }
}

// 화면 복귀 시: 이미 만든 오디오만 다시 깨운다 (새로 만들지는 않음)
export function resumeAudio() { try { if (AC && AC.state !== 'running') AC.resume().catch(() => {}) } catch (e) {} }

export function tone(f, d, type, vol, f2) {
  if (!AC) return;
  try {
    const o = AC.createOscillator(), g = AC.createGain(), t = AC.currentTime;
    o.type = type || 'square';
    o.frequency.setValueAtTime(f, t);
    if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
    g.gain.setValueAtTime(vol || .08, t);
    g.gain.exponentialRampToValueAtTime(.0001, t + d);
    o.connect(g).connect(AC.destination);
    o.start(t); o.stop(t + d);
  } catch (e) {}
}

export function fanfare() { [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .18, 'square', .07), i * 80)) }

// 전설 소환 팡파르: 빠른 상승 아르페지오 → 화음 → 반짝이는 고음
let lfT = 0;
export function legendFanfare() {
  const now = performance.now();
  if (now - lfT < 600) return; // 여러 개가 겹쳐도 한 번만
  lfT = now;
  [392, 523, 659, 784, 1047, 1319].forEach((f, i) => setTimeout(() => tone(f, .12, 'square', .06), i * 55));
  setTimeout(() => { for (const f of [523, 659, 784, 1047]) tone(f, .7, 'triangle', .07) }, 340);
  setTimeout(() => tone(131, .8, 'sawtooth', .05, 262), 340);
  [2093, 2637, 3136, 2637, 3520].forEach((f, i) => setTimeout(() => tone(f, .09, 'sine', .04), 420 + i * 70));
}

export function buzz(ms) { try { navigator.vibrate && navigator.vibrate(ms) } catch (e) {} }
