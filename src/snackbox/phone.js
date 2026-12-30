// The phone page: join, then show whatever the TV asks for. The TV decides everything.
import { BTN } from './config.js';
import { CHARACTERS, charById } from './characters/index.js';
import { MAPS } from './maps.js';
import { joinRoom } from './net.js';
import { portrait, drawMapPreview } from './draw.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const q = new URLSearchParams(location.search);

// A random id lets a phone get its player back after a reload. ?p=2 makes a
// second player on the same device, for testing.
const idKey = 'snackbox-id' + (q.get('p') || '');
let pid = store.get(idKey);
if (!/^[a-z0-9]{12,40}$/.test(pid || '')) { pid = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join(''); store.set(idKey, pid); }

let link = null, view = null, name = store.get('snackbox-name') || '';
const codeIn = $('#codein'), nameIn = $('#namein');
codeIn.value = (q.get('code') || '').replace(/\D/g, '').slice(0, 4);
nameIn.value = name;
(codeIn.value ? nameIn : codeIn).focus();
codeIn.oninput = () => { codeIn.value = codeIn.value.replace(/\D/g, '').slice(0, 4); if (codeIn.value.length === 4) nameIn.focus(); };

const WHY = { 'no-room': 'No game has that code. Check the TV.', full: 'That game is full.', ended: 'The TV left, so the game ended.', 'bad-id': 'Reload the page and try again.' };
const show = (s) => { document.body.dataset.screen = s; };
const banner = (t) => { $('#banner').textContent = t || ''; $('#banner').hidden = !t; };

$('#join').onsubmit = (e) => {
  e.preventDefault();
  name = nameIn.value.trim();
  if (codeIn.value.length !== 4) return ($('#err').textContent = 'The code is the 4 numbers on the TV.');
  if (!name) return ($('#err').textContent = 'Type a name so people know who beat them.');
  store.set('snackbox-name', name);
  $('#err').textContent = ''; $('#joinbtn').disabled = true;
  document.activeElement?.blur();
  link?.stop();
  link = joinRoom(codeIn.value, pid, {
    down: () => { release(); banner('Lost the connection. Reconnecting\u2026'); },
    replaced: () => leave('You joined from another tab.'),
    message(m) {
      if (m.t === 'err') return leave(WHY[m.why] || 'Could not join.');
      if (m.t === 'host') { banner(m.up ? '' : 'Waiting for the TV to come back\u2026'); if (m.up) link.send({ hello: name }); }
      if (m.d?.view) { view = m.d.view; render(); }
      if (m.d?.buzz) navigator.vibrate?.(m.d.buzz);
    },
  });
};
function leave(why) { link?.stop(); link = null; view = null; $('#joinbtn').disabled = false; $('#err').textContent = why; banner(''); show('join'); }

// ---- screens
const portraits = [];
function render() {
  const v = view, was = document.body.dataset.screen;
  document.documentElement.style.setProperty('--c', v.color);
  const s = v.screen === 'results' ? 'lobby' : v.screen === 'fight' && v.place ? 'out' : v.screen;
  if (s !== was) { show(s); release(); navigator.wakeLock?.request('screen').catch(() => {}); }
  for (const e of document.querySelectorAll('.who')) e.textContent = v.name;
  if (s === 'lobby') {
    $('#place').textContent = v.screen === 'results' && v.place ? (v.place === 1 ? 'You won!' : `You finished #${v.place}`) : 'You\u2019re in!';
    $('#ready').textContent = v.ready ? 'Ready!' : v.screen === 'results' ? 'Play again' : 'I\u2019m ready';
    $('#ready').classList.toggle('on', v.ready);
    $('#lobbytext').textContent = v.countdown ? `Starting in ${v.countdown}` : v.count < 2 ? 'It takes two to fight.' : v.ready && v.waiting.length ? `Waiting for ${v.waiting.join(', ')}` : 'The game starts when everyone is ready.';
    $('#menu').hidden = v.screen !== 'results';
    $('#leader').hidden = !v.leader;
    $('#bots').textContent = v.bots;
    $('#music').textContent = v.music ? 'On' : 'Off'; $('#music').setAttribute('aria-pressed', v.music);
  }
  if (s === 'pick') {
    const ch = charById(v.char);
    for (const b of $('#grid').children) { const on = b.dataset.id === v.char; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.disabled = v.locked; }
    for (const p of portraits) p.color = v.color;
    $('#cname').textContent = ch.name; $('#ctag').textContent = ch.tagline; $('#cspec').textContent = ch.special;
    const bar = (id, x) => { $(id).style.width = `${Math.max(12, Math.min(100, x))}%`; };
    bar('#sp', (ch.run - 4) * 14); bar('#wt', (ch.weight - 60) * 1.3); bar('#pw', (ch.moves.side.hits[0].dmg - 9) * 10);
    $('#lock').textContent = v.locked ? 'Locked in! Tap to change' : `Fight as ${ch.name}`; $('#lock').classList.toggle('on', v.locked);
    $('#picktext').textContent = v.locked && v.waiting.length ? `Waiting for ${v.waiting.join(', ')}` : '';
  }
  if (s === 'map') for (const b of $('#maps').children) { const on = b.dataset.id === v.vote; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }
  if (s === 'fight') { $('#lives').replaceChildren(...Array.from({ length: v.stocks }, () => el('i'))); $('#endbtn').hidden = !v.leader; $('#sure').hidden = true; }
  if (s === 'out') $('#outplace').textContent = v.place === 1 ? 'You won!' : `Out! #${v.place}`;
}
$('#ready').onclick = () => link?.send({ ready: !view.ready });
$('#menu').onclick = () => link?.send({ menu: 1 });
$('#more').onclick = () => link?.send({ bots: 1 });
$('#less').onclick = () => link?.send({ bots: -1 });
$('#music').onclick = () => link?.send({ music: !view.music });
$('#lock').onclick = () => link?.send({ lock: !view.locked });
$('#endbtn').onclick = () => { $('#sure').hidden = false; };
$('#no').onclick = () => { $('#sure').hidden = true; };
$('#yes').onclick = () => link?.send({ end: 1 });
for (const ch of CHARACTERS) {
  const b = el('button'); b.type = 'button'; b.dataset.id = ch.id;
  const cv = el('canvas'); cv.width = 118; cv.height = 128;
  b.append(cv, el('span', '', ch.name)); b.onclick = () => link?.send({ char: ch.id });
  portraits.push({ cv, char: ch, color: '#fff' }); $('#grid').append(b);
}
for (const m of MAPS) {
  const b = el('button'); b.type = 'button'; b.dataset.id = m.id;
  const cv = el('canvas'); cv.width = 480; cv.height = 270; drawMapPreview(cv, m);
  b.append(cv, el('span', '', m.name)); b.onclick = () => link?.send({ vote: m.id }); $('#maps').append(b);
}
const anim = (ms) => { requestAnimationFrame(anim); if (document.body.dataset.screen === 'pick') for (const p of portraits) portrait(p.cv, p.char, p.color, ms / 1000, { cheer: p.char.id === view?.char && view.locked }); };
requestAnimationFrame(anim);

// ---- controller
let sx = 0, sy = 0, held = 0, sent = '';
const push = () => {
  if (document.body.dataset.screen !== 'fight') return;
  const m = JSON.stringify([sx, sy, held]);
  if (m !== sent) { sent = m; link?.send({ i: [sx, sy, held] }); }
};
function release() { sx = sy = held = 0; keys.clear(); stickId = null; knob(0, 0, false); for (const b of document.querySelectorAll('.btns button')) b.classList.remove('down'); if (sent) push(); sent = ''; }

// The stick appears wherever the left thumb lands and follows if it slides far.
const zone = $('#stick'), R = 52;
let stickId = null, ox = 0, oy = 0;
const knob = (x, y, on) => { zone.classList.toggle('on', on); if (on) { const r = zone.getBoundingClientRect(); zone.style.setProperty('--x', `${ox - r.left}px`); zone.style.setProperty('--y', `${oy - r.top}px`); } zone.style.setProperty('--dx', `${x}px`); zone.style.setProperty('--dy', `${y}px`); };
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

for (const b of document.querySelectorAll('.btns button')) {
  const bit = BTN[b.dataset.b];
  const up = () => { held &= ~bit; b.classList.remove('down'); push(); };
  b.addEventListener('pointerdown', (e) => { e.preventDefault(); b.setPointerCapture(e.pointerId); held |= bit; b.classList.add('down'); push(); navigator.vibrate?.(8); });
  b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
}
// iPhone Safari ignores touch-action in places; this stops zooming and scrolling mid fight.
for (const t of ['touchstart', 'touchmove', 'gesturestart', 'contextmenu']) $('#pad').addEventListener(t, (e) => { if (!e.target.closest('.small')) e.preventDefault(); }, { passive: false });

// A keyboard works too, for testing on a computer.
const keys = new Set(), KEY = { j: BTN.ATTACK, k: BTN.SPECIAL, l: BTN.SHIELD, ' ': BTN.JUMP };
const onKey = (e, down) => {
  if (document.body.dataset.screen !== 'fight' || e.repeat) return;
  const k = e.key.toLowerCase(); if (down) keys.add(k); else keys.delete(k);
  const a = (x, y) => (keys.has(x) || keys.has(y) ? 8 : 0);
  sx = a('d', 'arrowright') - a('a', 'arrowleft'); sy = a('s', 'arrowdown') - a('w', 'arrowup');
  held = Object.entries(KEY).reduce((h, [n, b]) => h | (keys.has(n) ? b : 0), 0); if (k === ' ') e.preventDefault(); push();
};
addEventListener('keydown', (e) => onKey(e, true)); addEventListener('keyup', (e) => onKey(e, false));
document.addEventListener('visibilitychange', () => { if (document.hidden) release(); else { link?.wake(); navigator.wakeLock?.request('screen').catch(() => {}); } });
show('join');
