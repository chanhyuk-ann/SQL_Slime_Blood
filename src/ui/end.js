// ---- 게임 시작 · 종료 화면 (순위 · MVP 칭호 · 축하 꽃가루) ----
import { W, COL } from '../config.js';
import { G, nm } from '../state.js';
import { say } from '../fx.js';
import { tone, fanfare, initAudio } from '../audio.js';
import { setup } from '../sim/setup.js';
import { sendSnap } from '../net/snapshot.js';
import { $, esc, ui } from './hud.js';

export function finish(lost) {
  if (!G.running && !lost && G.MODE !== 'client' && $('end').hidden === false) return;
  G.running = false; G.gacha = null; ui();
  if (G.MODE === 'host') sendSnap();
  const P = G.P, ME = G.ME, MODE = G.MODE;
  const rank = [...P].sort((a, b) => b.kills - a.kills), me = P[ME], pos = me ? rank.indexOf(me) + 1 : 0;
  $('eh').textContent = lost ? '연결 끊김' : !me ? '경기 종료' : pos === 1 ? '우승!' : pos + '위';
  $('es').innerHTML = me ? `최고 콤보 <b>${me.best}</b> · 피버 <b>${me.fc}</b>회 · 거점 점령 <b>${me.caps}</b> · 소환 <b>${me.summons}</b>(전설 ${me.legends}) · 황금 슬라임 <b>${me.gk}</b>` : '';
  $('et').innerHTML = [['🔥', '콤보왕', p => p.best, p => p.best + '콤보'], ['💥', '피버왕', p => p.fc, p => p.fc + '회'], ['🚩', '거점왕', p => p.caps, p => p.caps + '곳'],
    ['🎰', '가챠왕', p => p.legends * 1000 + p.summons, p => p.legends ? '전설 ' + p.legends : '소환 ' + p.summons + '회'], ['👑', '황금 사냥꾼', p => p.gk, p => p.gk + '마리']].map(([ic, t, f, lb]) => {
    const mx = Math.max(...P.map(f));
    if (!(mx > 0)) return '';
    return `<span>${ic} ${t} · ${P.filter(p => f(p) === mx).map(p => `<i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${COL[p.id]}"></i>${esc(nm(p.id))}`).join(', ')} <b>(${lb(P.find(p => f(p) === mx))})</b></span>`;
  }).join('');
  $('el').innerHTML = rank.map((p, i) => `<li class="${p.id === ME ? 'me' : ''}"><b>${i + 1}</b><i style="width:12px;height:12px;border-radius:50%;background:${COL[p.id]}"></i>${esc(nm(p.id))}${MODE !== 'solo' && !p.human && p.id !== ME ? ' <small style="color:var(--dim)">AI</small>' : ''}<span>${p.kills}킬</span></li>`).join('');
  $('again').hidden = MODE === 'client'; $('endwait').hidden = MODE !== 'client' || !!lost; $('endleave').hidden = MODE === 'solo';
  if (pos === 1) { fanfare(); for (let i = 0; i < 160; i++) G.FX.push({ x: Math.random() * W, y: -20 - Math.random() * 300, vx: (Math.random() - .5) * 60, vy: 80 + Math.random() * 120, g: 60, r: 6 + Math.random() * 6, c: COL[i % 6], l: 4, conf: 1 }) }
  setTimeout(() => { $('end').hidden = false }, pos === 1 ? 900 : 300);
}

export function beginLocal() {
  $('start').hidden = true; $('end').hidden = true; $('lobby').hidden = true;
  G.running = true; G.paused = false; say('전투 시작!', '#fff', 1.4); tone(440, .12); setTimeout(() => tone(880, .2), 120); ui();
}

export function start() {
  initAudio(); G.MODE = 'solo'; G.ME = 0; G.VROT = 0; setup();
  G.P[0].human = true; G.P[0].prod = document.querySelector('#prod .sel').dataset.t;
  beginLocal();
}
