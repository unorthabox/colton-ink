// The phone page: join, then show whatever the TV asks for. The TV decides
// everything, and a picked game brings its own phone screens.
import { GAMES, gameById } from './games/index.js';
import { joinRoom } from './net.js';
import { el } from './ui.js';

const $ = (s) => document.querySelector(s);
const store = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch {} } };
const q = new URLSearchParams(location.search);

// A random id lets a phone get its player back after a reload. ?p=2 makes a
// second player on the same device, for testing.
const idKey = 'snackbox-id' + (q.get('p') || '');
let pid = store.get(idKey);
if (!/^[a-z0-9]{12,40}$/.test(pid || '')) { pid = [...crypto.getRandomValues(new Uint8Array(12))].map((b) => b.toString(16).padStart(2, '0')).join(''); store.set(idKey, pid); }

let link = null, view = null, game = null, gameId = null, name = store.get('snackbox-name') || '';
const codeIn = $('#codein'), nameIn = $('#namein');
codeIn.value = (q.get('code') || '').replace(/\D/g, '').slice(0, 4);
nameIn.value = name;
(codeIn.value ? nameIn : codeIn).focus();
codeIn.oninput = () => { codeIn.value = codeIn.value.replace(/\D/g, '').slice(0, 4); if (codeIn.value.length === 4) nameIn.focus(); };

const WHY = { 'no-room': 'No game has that code. Check the TV.', full: 'That game is full.', ended: 'The TV left, so the game ended.', 'bad-id': 'Reload the page and try again.' };
const send = (d) => link?.send(d);
const show = (s) => { document.body.dataset.screen = s; };
const banner = (t) => { $('#banner').textContent = t || ''; $('#banner').hidden = !t; };
const awake = () => navigator.wakeLock?.request('screen').catch(() => {});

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
    down: () => { game?.release?.(); banner('Lost the connection. Reconnecting\u2026'); },
    replaced: () => leave('You joined from another tab.'),
    message(m) {
      if (m.t === 'err') return leave(WHY[m.why] || 'Could not join.');
      if (m.t === 'host') { banner(m.up ? '' : 'Waiting for the TV to come back\u2026'); if (m.up) send({ hello: name }); }
      if (m.d?.view) { view = m.d.view; render(); }
      if (m.d?.buzz) navigator.vibrate?.(m.d.buzz);
    },
  });
};
function leave(why) { link?.stop(); link = null; view = null; closeGame(); $('#joinbtn').disabled = false; $('#err').textContent = why; banner(''); show('join'); }

// ---- the picked game
function closeGame() { game?.destroy?.(); game = null; gameId = null; $('#game').replaceChildren(); delete $('#game').dataset.phase; }
async function openGame(id) {
  gameId = id;
  try {
    const { default: create } = await gameById(id).phone();
    if (gameId !== id || game) return; // the TV moved on while this loaded
    game = create({ root: $('#game'), send });
    render();
  } catch { if (gameId === id) { gameId = null; banner('The game didn\u2019t load. Reload this page.'); } }
}

function render() {
  const v = view;
  if (!v) return;
  document.documentElement.style.setProperty('--c', v.color);
  if (v.screen !== 'game' && gameId) closeGame();
  if (v.screen === 'game') {
    if (gameId !== v.game) { closeGame(); openGame(v.game); }
    if (!game) return; // draws once it has loaded
    show('game'); game.render(v.view, v);
    return;
  }
  const s = v.screen === 'results' ? 'lobby' : v.screen;
  if (s !== document.body.dataset.screen) { show(s); awake(); }
  for (const e of document.querySelectorAll('.shell .who')) e.textContent = v.name;
  if (s === 'lobby') {
    const again = v.screen === 'results';
    $('#place').textContent = again && v.place ? (v.place === 1 ? 'You won!' : `You finished #${v.place}`) : 'You\u2019re in!';
    $('#ready').textContent = v.ready ? 'Ready!' : again ? 'Play again' : 'I\u2019m ready'; $('#ready').classList.toggle('on', v.ready);
    $('#menu').hidden = !again;
    $('#lobbytext').textContent = v.countdown ? `Starting in ${v.countdown}` : v.short ? 'One more player is needed.' : v.ready && v.waiting.length ? `Waiting for ${v.waiting.join(', ')}` : again ? 'The next round starts when everyone is ready.' : 'Picking a game starts when everyone is ready.';
  }
  if (s === 'menu') {
    $('#menuhead').textContent = v.leader ? 'Pick a game' : `${v.lead} is picking a game`;
    $('#games').hidden = $('#back').hidden = !v.leader;
    for (const b of $('#games').children) b.disabled = !v.can.includes(b.dataset.id);
    $('#menunote').textContent = !v.leader ? 'Watch the TV.' : v.can.length ? '' : 'You need one more player. Get a friend, or add a computer player.';
  }
  if (s === 'lobby' || s === 'menu') {
    $(`.s-${s}`).append($('#leader')); // the same controls on both screens
    $('#leader').hidden = !v.leader;
    $('#bots').textContent = v.bots;
    $('#music').textContent = v.music ? 'On' : 'Off'; $('#music').setAttribute('aria-pressed', v.music);
  }
}
$('#ready').onclick = () => send({ ready: !view.ready });
$('#menu').onclick = () => send({ menu: 1 });
$('#back').onclick = () => send({ menu: 1 });
$('#more').onclick = () => send({ bots: 1 });
$('#less').onclick = () => send({ bots: -1 });
$('#music').onclick = () => send({ music: !view.music });
for (const g of GAMES) {
  const b = el('button'), img = el('img'); b.type = 'button'; b.dataset.id = g.id; img.src = g.cover; img.alt = '';
  b.append(img, el('span', '', g.name)); b.onclick = () => send({ pick: g.id }); $('#games').append(b);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) game?.release?.(); else { link?.wake(); awake(); } });
show('join');
