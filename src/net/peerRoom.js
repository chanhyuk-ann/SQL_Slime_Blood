// ---- 일반 웹 환경용 room 대체: PeerJS ----
// 방장 = 허브(Peer ID 'sb-slime-'+코드), 참가자는 방장에게만 연결한다.
// claude.ai artifact의 room과 같은 인터페이스(join · presence · onPeers · on · emit · peers · rtt · leave)를 흉내 낸다.
// PeerJS는 별도 청크로 동적 import 한다: 불러오지 못해도 혼자 하기는 그대로 동작.
import { ICE_SERVERS } from '../config.js';

let Peer = null;
let peerP = null;
export function loadPeer() {
  if (!peerP) peerP = import('peerjs').then(m => { Peer = m.Peer || (m.default && m.default.Peer) || m.default; return !!Peer }, () => false);
  return peerP;
}
export const peerLoaded = () => !!Peer;

export const PeerRoom = {
  join(name, host) {
    return new Promise((res, rej) => {
      const hid = 'sb-slime-' + String(name).replace(/^sb-/, '').toLowerCase(), opt = { config: { iceServers: ICE_SERVERS } };
      let peer, me = null, ok = false, dead = false, hc = null, list = [], sig = '', pingI = 0;
      const myPres = {}, PS = new Map(), L = {}, PC = [];
      try { peer = host ? new Peer(hid, opt) : new Peer(opt) } catch (e) { rej({ code: 'browser-incompatible' }); return }
      const to = setTimeout(() => fail(me ? 'timeout' : 'network'), 10000);
      const fail = c => { if (ok || dead) return; dead = true; clearTimeout(to); try { peer.destroy() } catch (e) {} rej({ code: c }) };
      const pub = () => [{ peer: me, presence: { nick: myPres.nick, host: host ? 1 : 0 } }, ...[...PS].map(([id, s]) => ({ peer: id, presence: { nick: s.p.nick, host: 0 } }))];
      const view = a => ({ peers: a.map(p => ({ ...p, isMe: p.peer === me, sameTab: p.peer === me, kind: 'viewer' })) });
      const fire = () => { const ch = view(host ? pub() : list); for (const f of PC) try { f(ch) } catch (e) {} };
      const send = (c, m) => { try { if (c.open) c.send(m) } catch (e) {} };
      const changed = () => { const p = pub(), s = JSON.stringify(p); if (s === sig) return; sig = s; for (const [, x] of PS) send(x.c, { t: 'peers', v: p }); fire() };
      const drop = id => { const s = PS.get(id); if (!s) return; PS.delete(id); try { s.c.close() } catch (e) {} changed() };
      const api = {
        presence(o) { Object.assign(myPres, o); if (host) changed(); else if (hc) send(hc, { t: 'pres', v: o }); return Promise.resolve() },
        onPeers(cb) { PC.push(cb); setTimeout(() => { try { cb(view(host ? pub() : list)) } catch (e) {} }, 0); return () => {} },
        on(t, cb) { (L[t] || (L[t] = [])).push(cb); return () => {} },
        emit(t, d) { const m = { t: 'm', k: t, d }; if (host) { for (const [, x] of PS) send(x.c, m) } else if (hc) send(hc, m); return Promise.resolve() },
        peers() { return host ? [{ peer: me, isMe: true, sameTab: true, kind: 'viewer', presence: myPres }, ...[...PS].map(([id, s]) => ({ peer: id, isMe: false, sameTab: false, kind: 'viewer', presence: s.p }))] : view(list).peers },
        rtt(id) { if (host && id === me) return 0; const s = PS.get(id); if (!s) return null; return performance.now() - s.seen > 3500 ? -1 : s.rtt },
        leave() { dead = true; clearInterval(pingI); for (const [, x] of PS) try { x.c.close() } catch (e) {} PS.clear(); try { hc && hc.close() } catch (e) {} try { peer.destroy() } catch (e) {} return Promise.resolve() },
      };
      peer.on('error', e => {
        const t = (e && e.type) || 'error';
        if (!ok) fail(t === 'peer-unavailable' ? 'peer-unavailable' : t === 'unavailable-id' ? 'unavailable-id' : t === 'browser-incompatible' || t === 'webrtc' ? 'browser-incompatible' : ['network', 'server-error', 'socket-error', 'socket-closed'].includes(t) ? 'network' : t);
      });
      peer.on('disconnected', () => { if (ok && !dead) setTimeout(() => { try { if (!dead && peer.disconnected) peer.reconnect() } catch (e) {} }, 1000) });
      peer.on('open', id => {
        if (dead) return;
        me = id;
        if (host) {
          ok = true; clearTimeout(to);
          peer.on('connection', c => {
            c.on('open', () => { if (dead || PS.size >= 10) { c.close(); return } PS.set(c.peer, { c, p: {}, rtt: null, seen: performance.now() }); changed(); send(c, { t: 'peers', v: pub() }) });
            c.on('data', d => {
              const s = PS.get(c.peer);
              if (!s || !d || typeof d !== 'object') return;
              if (d.t === 'pres' && d.v && typeof d.v === 'object') { if (typeof d.v.nick === 'string') s.p.nick = d.v.nick.slice(0, 8); if ('cmd' in d.v) s.p.cmd = d.v.cmd; changed() }
              else if (d.t === 'pong') { const r = performance.now() - (+d.s); s.seen = performance.now(); if (r >= 0 && r < 60000) s.rtt = Math.round(r) }
            });
            c.on('close', () => drop(c.peer)); c.on('error', () => drop(c.peer));
          });
          pingI = setInterval(() => { const n = performance.now(); for (const [id, s] of PS) { if (n - s.seen > 6000) { drop(id); continue } send(s.c, { t: 'ping', s: n }) } }, 2000);
          res(api);
        }
        else {
          hc = peer.connect(hid, { reliable: true, serialization: 'json' }); list = [{ peer: me, presence: {} }];
          hc.on('open', () => { if (dead) return; ok = true; clearTimeout(to); res(api) });
          hc.on('iceStateChanged', s => { if (s === 'failed') fail('timeout') });
          hc.on('data', d => {
            if (!d || typeof d !== 'object') return;
            if (d.t === 'm' && typeof d.k === 'string') { for (const f of L[d.k] || []) try { f({ data: d.d, isMe: false }) } catch (e) {} }
            else if (d.t === 'peers' && Array.isArray(d.v)) { list = d.v.filter(p => p && typeof p.peer === 'string').map(p => ({ peer: p.peer, presence: p.presence && typeof p.presence === 'object' ? p.presence : {} })); fire() }
            else if (d.t === 'ping') send(hc, { t: 'pong', s: d.s });
          });
          hc.on('close', () => { if (dead) return; list = list.filter(p => p.peer === me); fire() });
        }
      });
    });
  },
};
