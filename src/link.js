// The line to the other player, by way of the match server (rooms.mjs). What decides something in the match is numbered and kept until the other
// side has confirmed it, so after a lost connection it is simply sent again and the rally goes on where it was. Reports of where you are ('b') are
// not kept: the next one is newer.
const RETRY = [300, 600, 1200, 2000], QUIET = 5000, GIVE_UP = 45000;      // ms: waits between tries, silence after which a connection counts as dead, and the time to give up

// on: room(code) no(why) foe({ me, first, target, delay() }) message(m) peer(here, secondsLeft) line(ok) won(why) lost(why) again() left()
export function createLink(on, { url, Socket = globalThis.WebSocket, now = () => performance.now() } = {}) {
  let ws = null, seat = null, game = 0, seq = 0, got = 0, out = [], tries = 0, downAt = 0, heard = 0, timer = 0, beat = 0, over = false, trips = [], here = true, echoed = -1e9, resent = -1e9, later = 0, told = false, missed = 0, goneAt = 0, backAt = 0, wish = [];      // missed: ms the page was out of view in this match; wish: done and again, for a line that broke just then
  const raw = o => { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); };
  const post = o => raw({ t: 'm', g: game, i: o.i, a: got, m: o.m });

  function open(hello) {
    clearTimeout(timer); told = false; const s = ws = new Socket(url); heard = now();
    s.onopen = () => { if (s === ws) { heard = now(); raw(hello()); } };
    s.onmessage = e => { if (s === ws) { heard = now(); let m; try { m = JSON.parse(e.data); } catch { return; } take(m); } };
    s.onclose = s.onerror = () => { if (s === ws) dropped(); };
    if (!beat) beat = setInterval(check, 1000);
  }
  function check() {
    if (!ws) return; if (now() - heard > QUIET) { const s = ws; dropped(); try { s.close(); } catch { /* already gone */ } return; }
    raw({ t: 'hi' }); if (game) raw({ t: 'm', p: now() });
  }
  function dropped() {
    ws = null; if (over) return;
    if (!seat) { if (told) return; stop(); on.no('line'); return; }      // turned away with a reason: the next try opens a new line
    if (!downAt) { downAt = now(); tries = 0; on.line(false); }
    if (now() - downAt > GIVE_UP) { stop(); on.lost('line'); return; }
    clearTimeout(timer); timer = setTimeout(open, RETRY[Math.min(tries++, RETRY.length - 1)], () => ({ t: 'back', code: seat.code, key: seat.key, game }));
  }
  function stop() { over = true; clearTimeout(timer); clearInterval(beat); beat = 0; const s = ws; ws = null; try { s?.close(); } catch { /* already gone */ } }
  // After a break: everything not yet confirmed once more, in portions that never look like a flood to the server
  function again(now1) { clearTimeout(later); if (over) return; const wait = 900 - (now() - resent); if (!now1 && wait > 0) { later = setTimeout(again, wait); return; } resent = now(); portion(0); }
  function portion(from) { if (over) return; const rest = out.filter(o => o.i > from), part = rest.slice(0, 40); for (const o of part) post(o); if (rest.length > 40) later = setTimeout(portion, 700, part[39].i); }

  function take(m) {
    if (m.t === 'm') {
      if (m.p !== undefined) { if (typeof m.p === 'number' && now() - echoed > 90) { echoed = now(); raw({ t: 'm', q: m.p }); } return; }      // never more or longer than what a fair player asks for
      if (m.q !== undefined) { const d = (now() - m.q) / 1000; if (d >= 0 && d < 5) { trips.push(d); if (trips.length > 7) trips.shift(); } return; }
      if (m.g !== game) return; while (out.length && out[0].i <= m.a) out.shift();
      if (m.i === undefined) return on.message(m.m); if (m.i !== got + 1) return;      // seen already, or one before it is missing: it comes again
      got++; return on.message(m.m);
    }
    if (m.t === 'room') { seat = { code: m.code, key: m.key }; on.room(m.code); if (!here) raw({ t: 'away' }); }
    else if (m.t === 'foe') { game = m.game; seq = got = 0; out = []; wish = []; missed = 0; goneAt = now(); on.foe({ me: m.me, first: !!m.first, target: m.target === 11 ? 11 : 5 }); for (let i = 0; i < 5; i++) setTimeout(() => raw({ t: 'm', p: now() }), i * 200); }
    else if (m.t === 'back') { downAt = 0; on.line(true); again(true); raw({ t: here ? 'here' : 'away' }); if (m.game === game) for (const t of wish) raw({ t }); }      // done and again are not numbered: said once more, but never into the next match
    else if (m.t === 'peer') { if (m.on) again(); on.peer(!!m.on, m.left || 0); }
    else if (m.t === 'no') { const had = seat; if (had) { stop(); on.lost(m.why === 'gone' && missed + now() - Math.max(downAt, backAt) < 40000 ? 'line' : m.why); } else { told = true; on.no(m.why); } }      // the server would have kept the seat for 40 s: it has been restarted, and nobody is to blame
    else if (m.t === 'won') on.won(m.why); else if (m.t === 'lost') { stop(); on.lost(m.why); }
    else if (m.t === 'again') on.again(); else if (m.t === 'left') { stop(); on.left(); }
  }
  return {
    host(me, target) { open(() => ({ t: 'host', me, target })); },
    join(code, me) { told = false; if (ws?.readyState === 1) raw({ t: 'join', code, me }); else open(() => ({ t: 'join', code, me })); },      // a second try after a wrong code uses the same connection
    send(m) { if (m.k === 'b') { raw({ t: 'm', g: game, a: got, m }); return; } const o = { i: ++seq, m }; out.push(o); post(o); },
    away(gone) { if (gone && here) goneAt = now(); else if (!gone && !here) { backAt = now(); missed += backAt - goneAt; } here = !gone; if (seat) raw({ t: gone ? 'away' : 'here' }); if (!gone && ws && now() - heard > 1500) check(); },
    done() { wish.push('done'); raw({ t: 'done' }); }, again() { wish.push('again'); raw({ t: 'again' }); }, leave() { raw({ t: 'leave' }); setTimeout(stop, 50); over = true; }, stop,
    // seconds there and back, the middle of the last few measurements
    get delay() { return trips.length ? [...trips].sort((a, b) => a - b)[trips.length >> 1] : 0.1; },
    cut() { ws?.close(); },                          // for the tests: pull the plug
  };
}
