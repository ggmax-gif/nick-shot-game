// Pointer and keyboard to game actions. All numbers are CSS pixels and milliseconds.
const FIRE = 44, FAST = 250;      // a swipe is this far within this long
const TAP = 12, TAP_MS = 400;     // less movement than this, released this soon, is a tap
const CHORD = 45;                 // two arrows this close together make a diagonal
const REACH = 52, DEAD = 0.14;    // floating stick: full lean, and the share of it that is ignored
const SAMPLES = 12;

const DIR = { ArrowUp: [0, 1], KeyW: [0, 1], ArrowDown: [0, -1], KeyS: [0, -1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
const PRESS = { KeyJ: 'deep', Space: 'deep', KeyK: 'short', KeyL: 'boast' };

export function createInput(el, { mode = 'swipe', swipe, aim, stick, press, hold, release, pause }) {
  let enabled = true;
  const stop = new AbortController(), listen = (t, type, fn) => t.addEventListener(type, fn, { signal: stop.signal });
  Object.assign(el.style, { touchAction: 'none', userSelect: 'none', webkitUserSelect: 'none', webkitTouchCallout: 'none' });

  /* ---------- pointer ---------- */
  // Two reusable trackers: swipe mode uses the first only; stick mode uses one to run and one to hit.
  const track = () => ({ id: null, x: new Float64Array(SAMPLES), y: new Float64Array(SAMPLES), t: new Float64Array(SAMPLES), n: 0, x0: 0, y0: 0, t0: 0, fired: false });
  const hitter = track(), runner = track();

  function sample(k, x, y, t) { const i = k.n++ % SAMPLES; k.x[i] = x; k.y[i] = y; k.t[i] = t; }
  function begin(k, e) { k.id = e.pointerId; k.n = 0; k.fired = false; k.x0 = e.clientX; k.y0 = e.clientY; k.t0 = e.timeStamp; sample(k, e.clientX, e.clientY, e.timeStamp); try { el.setPointerCapture(e.pointerId); } catch { /* synthetic events have no capture */ } }
  function flick(k, dx, dy, t) { k.fired = true; const l = Math.hypot(dx, dy) || 1; if (mode === 'stick') { if (Math.abs(dx) / l > 0.9) press('boast', t, Math.sign(dx)); else press(dy >= 0 ? 'deep' : 'short', t); } else { swipe(dx / l, dy / l, t); aim(0, 0); } }      // t: when the finger did it, for the timing report

  // Looks back over the last 250 ms, so a thumb that rests on the glass and then flicks still counts
  function watch(k, x, y, t) {
    if (k.fired) return;
    let far = 0, fx = 0, fy = 0, fast = 0;      // fast: how far in the last 70 ms
    for (let i = Math.max(0, k.n - SAMPLES); i < k.n; i++) { const j = i % SAMPLES; if (t - k.t[j] > FAST) continue; const dx = x - k.x[j], dy = k.y[j] - y, d = Math.hypot(dx, dy); if (t - k.t[j] < 70 && d > fast) fast = d; if (d > far) { far = d; fx = dx; fy = dy; } }
    if (far >= FIRE) return flick(k, fx, fy, t);
    sample(k, x, y, t);
    if (mode === 'swipe') { const quick = fast * Math.min(FAST, SAMPLES * (t - k.t[(k.n - 2) % SAMPLES])) > FIRE * 70, dx = quick ? fx : x - k.x0, dy = quick ? fy : k.y0 - y, l = Math.hypot(dx, dy); l < TAP ? aim(0, 0) : aim(dx / l, dy / l); }      // where it would go if the thumb left now, or in a flick the way the swipe will count
  }
  function lean(e) {
    const k = runner; let x = (e.clientX - k.x0) / REACH, y = (k.y0 - e.clientY) / REACH; const l = Math.hypot(x, y);
    if (l > 1) { k.x0 = e.clientX - x / l * REACH; k.y0 = e.clientY + y / l * REACH; x /= l; y /= l; } // the centre follows, so turning back is immediate
    move(l < DEAD ? 0 : x, l < DEAD ? 0 : y);
  }

  listen(el, 'pointerdown', e => {
    if (!enabled || e.button > 0 || e.target.closest?.('button, a, input')) return;
    if (mode === 'stick' && runner.id === null && e.clientX - el.getBoundingClientRect().left < el.clientWidth / 2) return begin(runner, e);
    if (mode === 'swipe' || hitter.id === null) { begin(hitter, e); aim(0, 0); } // the newest finger swipes, so a resting thumb or palm cannot block it
  });
  listen(el, 'pointermove', e => {
    if (e.pointerId === runner.id) lean(e);
    else if (e.pointerId === hitter.id) watch(hitter, e.clientX, e.clientY, e.timeStamp);
  });
  listen(el, 'pointerup', e => {
    if (e.pointerId === runner.id) { runner.id = null; move(0, 0); }
    if (e.pointerId !== hitter.id) return;
    hitter.id = null; aim(0, 0);
    if (hitter.fired) return;
    const dx = e.clientX - hitter.x0, dy = hitter.y0 - e.clientY;
    if (Math.hypot(dx, dy) >= TAP) flick(hitter, dx, dy, e.timeStamp);
    else if (mode === 'swipe' && e.timeStamp - hitter.t0 <= TAP_MS) flick(hitter, 0, 0, e.timeStamp); // in stick mode a stray tap is not a shot
  });
  for (const type of ['pointercancel', 'lostpointercapture']) listen(el, type, e => {
    if (e.pointerId === hitter.id) { hitter.id = null; aim(0, 0); }
    if (e.pointerId === runner.id) { runner.id = null; move(0, 0); }
  });
  listen(el, 'contextmenu', e => e.preventDefault());

  /* ---------- keyboard ---------- */
  const shots = new Set();                                    // shot keys that are down: they aim until you let go
  const held = new Set(); // codes in the order they went down, so the latest wins on each axis
  let half = 0;                                               // one arrow of a diagonal is up: the other mostly follows within a few ms, and in between the stick would point somewhere you never aimed
  let sx = 0, sy = 0, timer = 0, cx = 0, cy = 0, ly = 0, lt = -1e9;      // ly, lt: the last up or down key, and when
  function move(x, y) { if (x === sx && y === sy) return; sx = x; sy = y; stick(x, y); }
  function heldDir() { let x = 0, y = 0; for (const c of held) { if (DIR[c][0]) x = DIR[c][0]; else y = DIR[c][1]; } return [x, y]; }
  function run() { clearTimeout(half); half = 0; const [x, y] = heldDir(), l = Math.hypot(x, y) || 1; move(x / l, y / l); }
  function fire() { clearTimeout(timer); timer = 0; const l = Math.hypot(cx, cy); if (l) swipe(cx / l, cy / l); cx = cy = 0; }
  function chord([x, y]) {
    const now = performance.now(); if (x) cx = x; else { cy = y; ly = y; lt = now; }
    const [hx, hy] = heldDir(); if (!cx) cx = hx; if (!cy) cy = hy || (now - lt < 150 ? ly : 0); // a side key already held aims the shot
    if (cx && cy) fire(); else if (!timer) timer = setTimeout(fire, CHORD);
  }
  function letUp() { const [x, y] = heldDir(); if (sx && sy && !x !== !y) half ||= setTimeout(run, CHORD); else run(); }
  function reset() { clearTimeout(half); half = 0; clearTimeout(timer); timer = cx = cy = 0; held.clear(); if (shots.size) { shots.clear(); release(null); } hitter.id = runner.id = null; aim(0, 0); move(0, 0); }

  listen(window, 'keydown', e => {
    if (!enabled || e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey || e.isComposing || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (e.target.tagName === 'BUTTON' && (e.code === 'Space' || e.code === 'Enter')) return; // let a focused button work
    const dir = DIR[e.code], shot = mode === 'stick' && PRESS[e.code], stopKey = e.key === 'Escape' || e.key.toLowerCase() === 'p', tap = mode === 'swipe' && e.code === 'Space';
    if (!dir && !shot && !stopKey && !tap) return;
    e.preventDefault();
    if (e.repeat) return;
    if (stopKey) return pause();
    if (shot) { shots.add(e.code); return hold(shot, e.timeStamp); }
    if (tap) return swipe(0, 0);
    held.add(e.code);
    if (mode === 'stick') run(); else chord(dir);
  });
  listen(window, 'keyup', e => {
    if (e.key === 'Meta') return reset(); // macOS sends no keyup for letters released while Cmd is down
    if (held.delete(e.code) && mode === 'stick') letUp();
    if (shots.delete(e.code)) release(PRESS[e.code]);
  });
  listen(window, 'blur', reset);
  listen(document, 'visibilitychange', () => { if (document.hidden) reset(); });

  return {
    setMode(m) { reset(); mode = m; },
    get enabled() { return enabled; }, set enabled(v) { enabled = !!v; if (!enabled) reset(); },
    destroy() { reset(); stop.abort(); },
  };
}
