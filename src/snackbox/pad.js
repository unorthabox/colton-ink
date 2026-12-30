// The phone as a game controller: a thumb stick and up to four buttons. Any game can use it.
// TV side: newPad() per player, readPad() for each message, takePad() once per game step.
export const newPad = () => ({ x: 0, y: 0, held: 0, pressed: 0 });
export function readPad(pad, i) {
  if (!Array.isArray(i)) return;
  const [x, y, held] = i.map((v) => Number(v) | 0), k = (v) => Math.max(-1, Math.min(1, v / 8));
  pad.pressed |= held & ~pad.held; // remembered, so a very quick tap still counts
  pad.x = k(x); pad.y = k(y); pad.held = held;
}
export const takePad = (pad) => { const now = { ...pad }; pad.pressed = 0; return now; };

// Phone side. buttons: [{bit, label, color, key}], shown two by two. Sends {i: [x, y, buttons]}.
export function createPad(root, buttons, send) {
  root.classList.add('pad');
  root.innerHTML = `
    <div class="stick"><span>Move</span><i></i></div>
    <div class="top small"><b class="who"></b><span class="lives"></span><button class="endbtn" type="button" hidden>End</button></div>
    <div class="btns"></div>
    <div class="sure small" hidden><p>End this game for everyone?</p><button class="yes" type="button">End it</button><button class="no" type="button">Keep playing</button></div>`;
  const $ = (s) => root.querySelector(s), off = new AbortController(), opt = { signal: off.signal };
  const zone = $('.stick'), keys = new Set(), R = 52;
  let sx = 0, sy = 0, held = 0, sent = '[0,0,0]', stickId = null, ox = 0, oy = 0;
  const push = () => { const m = JSON.stringify([sx, sy, held]); if (m !== sent) { sent = m; send({ i: [sx, sy, held] }); } };

  // The stick appears wherever the thumb lands and follows if it slides far.
  const knob = (x, y, on) => {
    zone.classList.toggle('on', on);
    if (on) { const r = zone.getBoundingClientRect(); zone.style.setProperty('--x', `${ox - r.left}px`); zone.style.setProperty('--y', `${oy - r.top}px`); }
    zone.style.setProperty('--dx', `${x}px`); zone.style.setProperty('--dy', `${y}px`);
  };
  zone.addEventListener('pointerdown', (e) => { if (stickId !== null) return; stickId = e.pointerId; zone.setPointerCapture(stickId); ox = e.clientX; oy = e.clientY; knob(0, 0, true); });
  zone.addEventListener('pointermove', (e) => {
    if (e.pointerId !== stickId) return;
    let dx = e.clientX - ox, dy = e.clientY - oy; const l = Math.hypot(dx, dy);
    if (l > R) { ox += dx * (1 - R / l); oy += dy * (1 - R / l); dx *= R / l; dy *= R / l; }
    const k = l < 10 ? 0 : 8 / R;
    sx = Math.round(dx * k); sy = Math.round(dy * k); knob(dx, dy, true); push();
  });
  const stickUp = (e) => { if (e.pointerId !== stickId) return; stickId = null; sx = sy = 0; knob(0, 0, false); push(); };
  zone.addEventListener('pointerup', stickUp); zone.addEventListener('pointercancel', stickUp);

  for (const { bit, label, color } of buttons) {
    const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.dataset.b = label; b.style.background = color;
    const up = () => { held &= ~bit; b.classList.remove('down'); push(); };
    b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); held |= bit; b.classList.add('down'); push(); navigator.vibrate?.(8); });
    b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    $('.btns').append(b);
  }
  // iPhone Safari ignores touch-action in places; this stops zooming and scrolling mid game.
  for (const t of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) root.addEventListener(t, (e) => { if (!e.target.closest('.small')) e.preventDefault(); }, { passive: false });

  // A keyboard works too, for testing on a computer.
  const onKey = (e, down) => {
    if (!root.offsetParent && getComputedStyle(root).display === 'none') return;
    if (e.repeat) return;
    const k = e.key.toLowerCase(); if (down) keys.add(k); else keys.delete(k);
    const a = (x, y) => (keys.has(x) || keys.has(y) ? 8 : 0);
    sx = a('d', 'arrowright') - a('a', 'arrowleft'); sy = a('s', 'arrowdown') - a('w', 'arrowup');
    held = buttons.reduce((h, b) => h | (keys.has(b.key) ? b.bit : 0), 0);
    if (k === ' ') e.preventDefault();
    push();
  };
  addEventListener('keydown', (e) => onKey(e, true), opt); addEventListener('keyup', (e) => onKey(e, false), opt);

  $('.endbtn').onclick = () => { $('.sure').hidden = false; };
  $('.no').onclick = () => { $('.sure').hidden = true; };
  $('.yes').onclick = () => send({ end: 1 });
  return {
    render({ name, leader }, lives = 0) {
      $('.who').textContent = name; $('.endbtn').hidden = !leader;
      if ($('.lives').childElementCount !== lives) $('.lives').replaceChildren(...Array.from({ length: lives }, () => document.createElement('i')));
    },
    // Lets go of everything, for when the page is hidden or the screen changes.
    release() { sx = sy = held = 0; keys.clear(); stickId = null; knob(0, 0, false); for (const b of root.querySelectorAll('.btns button')) b.classList.remove('down'); $('.sure').hidden = true; push(); },
    destroy() { off.abort(); },
  };
}
