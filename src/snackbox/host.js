// The TV page. Owns the room, the players and the menu, and hands the screen to
// whichever game was picked. Nothing in here knows about a particular game.
import qrcode from 'qrcode-generator';
import { MAX_PLAYERS, COLORS } from './config.js';
import { GAMES, gameById } from './games/index.js';
import { hostRoom } from './net.js';
import { avatar } from './avatars.js';
import { el, card, waitingFor } from './ui.js';
import { sfx, unlock, soundOn, audio } from './sfx.js';
import { MENU_TUNE, music, setMusic, musicOn, pumpMusic } from './music.js';

const $ = (s) => document.querySelector(s);
const now = () => performance.now();
const clean = (s) => String(s ?? '').replace(/[\p{C}]/gu, '').trim().slice(0, 12);
const BOT_NAMES = ['Mort', 'Grub', 'Dreg', 'Fang', 'Moss', 'Soot', 'Wart'];

const players = []; // {pid, name, slot, color, connected, bot, ready, order, seen, memory}. ready is for the results screen
let screen = 'lobby', countdown = 0, relayUp = false, order = 0;
let current = null, game = null, loading = false, results = null; // current = entry in GAMES, game = its running code
const humans = () => players.filter((p) => !p.bot);
const present = () => humans().filter((p) => p.connected);
const leader = () => present().sort((a, b) => a.order - b.order)[0];
// A game with computer players can be picked by one person: it waits for enough players itself.
const canPlay = (g) => present().length >= (g.bots ? 1 : g.min);

// ---- phones
const net = hostRoom({
  room({ code, lan }) {
    relayUp = true;
    const origin = lan && ['localhost', '127.0.0.1'].includes(location.hostname) ? lan : location.origin;
    const join = `${origin}/play/`;
    $('#code').replaceChildren(...[...code].map((d) => el('b', '', d)));
    $('#url').textContent = join.replace(/^https?:\/\//, '').replace(/\/$/, '');
    $('#mini').textContent = `Join: ${$('#url').textContent}  code ${code}`;
    const qr = qrcode(0, 'M'); qr.addData(`${join}?code=${code}`); qr.make();
    const n = qr.getModuleCount(), cv = $('#qr'), c = cv.getContext('2d');
    cv.width = cv.height = n + 4;
    c.fillStyle = '#fff6d0'; c.fillRect(0, 0, n + 4, n + 4); c.fillStyle = '#150f1f';
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) c.fillRect(x + 2, y + 2, 1, 1);
    render();
  },
  down(tries) { if (tries >= 2) relayUp = false; render(tries); },
  replaced() { $('#notice').textContent = 'This room moved to another tab.'; $('#notice').hidden = false; },
  join() {},
  leave(pid) { const p = players.find((q) => q.pid === pid); if (p) { p.connected = false; p.seen = now(); game?.left?.(p); update(); } },
  message(pid, d) {
    if (!d || typeof d !== 'object') return;
    const p = players.find((q) => q.pid === pid);
    if (d.hello !== undefined) hello(pid, p, d); else if (p) act(p, d);
  },
});

function hello(pid, p, d) {
  const fresh = !p;
  if (fresh) {
    if (players.length >= MAX_PLAYERS) {
      const bot = (screen !== 'game' || game?.open?.()) && players.findLast((q) => q.bot);
      if (!bot) return net.kick(pid);
      players.splice(players.indexOf(bot), 1);
    }
    p = addPlayer({ pid });
    sfx('join');
  }
  p.connected = true; p.sent = '';
  p.name = clean(d.hello) || `Player ${p.slot + 1}`;
  if (fresh) game?.join?.(p);
  update();
}
function addPlayer(extra) {
  const slot = [...COLORS.keys()].find((i) => !players.some((p) => p.slot === i));
  const p = { slot, color: COLORS[slot], connected: true, bot: false, ready: false, order: order++, name: '', memory: {}, ...extra };
  players.push(p);
  players.sort((a, b) => a.slot - b.slot);
  return p;
}
function addBot() {
  if (players.length < MAX_PLAYERS) addPlayer({ pid: 'bot' + order, bot: true, ready: true, name: BOT_NAMES.find((n) => !players.some((p) => p.name === n)) });
}
function removeBot() { const b = players.findLast((q) => q.bot); if (b) players.splice(players.indexOf(b), 1); }

function act(p, d) {
  if (p === leader()) {
    if ('music' in d) setMusic(!!d.music);
    if (d.pick && picking()) { const g = gameById(d.pick); if (g && canPlay(g)) return startGame(g); }
    if (d.end && screen === 'game') return go('lobby');
    if (d.games && screen === 'game') return go('menu');
  }
  if (screen === 'game') return game?.message(p, d);
  if ('ready' in d && screen === 'results') { p.ready = !!d.ready; if (p.ready) sfx('ready'); }
  if (d.games && screen === 'results') return go('menu');
  if (d.menu && (screen === 'results' || (screen === 'menu' && p === leader()))) return go('lobby'); // same room, so more people can join
  update();
}

// ---- flow: lobby > game > results > the same game again, the menu, or the lobby.
// The lobby is the main menu, with the big code. The menu shows only the games. The first
// player can pick a game on either one.
const picking = () => screen === 'lobby' || screen === 'menu';
function go(next) {
  if (screen === 'game') { game?.destroy(); game = null; $('#game').replaceChildren(); document.body.classList.remove('immersive'); }
  screen = next; countdown = 0;
  for (const p of humans()) p.ready = false;
  if (picking()) while (players.some((p) => p.bot)) removeBot(); // they belong to the game that added them
  if (next !== 'game') update(); // startGame() does it once the game exists
}

async function startGame(entry) {
  if (loading) return;
  loading = true;
  let create;
  try { create = (await entry.host()).default; } catch { loading = false; $('#menutext').textContent = `${entry.name} didn\u2019t load. Reload this page and try again.`; return; }
  loading = false;
  if (screen === 'game' || !canPlay(entry)) return;
  go('game');
  current = entry;
  const root = $('#game');
  // Everything a game may use. See README.
  game = create({
    root,
    get players() { return players.filter((p) => entry.bots || !p.bot); }, // everyone in the room, also people who joined late
    present: () => present(),
    leader: () => leader(),
    min: entry.min,
    bots: (n) => (n > 0 ? addBot() : removeBot()),
    memory: (p) => (p.memory[entry.id] ??= {}),
    send: (pid, d) => net.to(pid, d),
    refresh: push,
    immersive: (on) => document.body.classList.toggle('immersive', on),
    menuTune: MENU_TUNE,
    finish(r) { results = r; go('results'); },
  });
  update();
}

// Called after every change: move on when everyone is ready.
function update() {
  if (screen === 'game') { game?.changed?.(); push(); return render(); }
  if (screen === 'results') {
    const here = present(), set = here.every((p) => p.ready) && canPlay(current);
    if (set && !countdown) countdown = 3; else if (!set) countdown = 0;
  }
  render();
}

setInterval(() => {
  let changed = false;
  if (screen !== 'game') for (const p of humans()) if (!p.connected && now() - p.seen > 20000) { players.splice(players.indexOf(p), 1); changed = true; }
  if (countdown > 0) {
    countdown--; changed = true;
    if (countdown) sfx('tick'); else return void startGame(current);
  }
  game?.second?.();
  if (changed) update();
}, 1000);

// What each phone should show. Only sent when it changed.
function push() {
  const lead = leader();
  for (const p of present()) {
    const v = { screen, name: p.name, color: p.color, leader: p === lead };
    if (screen === 'results') Object.assign(v, { ready: p.ready, waiting: present().filter((q) => !q.ready).map((q) => q.name), countdown });
    if (picking()) Object.assign(v, { music: musicOn(), lead: lead.name, can: GAMES.filter(canPlay).map((g) => g.id) });
    if (screen === 'results') Object.assign(v, { place: results.ranks.find((r) => r.pid === p.pid)?.place || 0, short: !canPlay(current) });
    if (screen === 'game') { const g = game?.view(p); if (g) Object.assign(v, { game: current.id, view: g }); else v.screen = 'wait'; }
    const s = JSON.stringify(v);
    if (s !== p.sent) { p.sent = s; net.to(p.pid, { view: v }); }
  }
}

// ---- screens
let paints = [], built = '';
const picture = (paint) => { const cv = el('canvas'); cv.width = 236; cv.height = 256; paints.push((t) => paint(cv, t)); return cv; };
function render(tries = 0) {
  if (screen !== 'game') push();
  document.body.dataset.screen = screen;
  $('#notice').hidden = relayUp || screen === 'game';
  if (!relayUp) $('#notice').textContent = tries >= 3 ? 'Can\u2019t reach the game server, so phones can\u2019t join yet. Still trying.' : 'Opening a room\u2026';
  const here = present(), waiting = waitingFor(here.filter((p) => !p.ready)), lead = leader();
  if (screen === 'lobby') $('#status').textContent = lead ? `${lead.name} picks a game on their phone` : 'Waiting for the first player';
  if (screen === 'menu') $('#menutext').textContent = !lead ? 'Waiting for a player' : `${lead.name} picks on their phone`;
  if (screen === 'results') $('#again').textContent = countdown ? `Next round in ${countdown}` : canPlay(current) ? waiting : 'One more player needed to go again';

  const key = JSON.stringify([screen, players.map((p) => [p.pid, p.name, p.ready, p.connected]), GAMES.map(canPlay)]);
  if (key === built || screen === 'game') return;
  built = key; paints = [];
  if (screen === 'lobby') $('#slots').replaceChildren(...COLORS.slice(0, MAX_PLAYERS).map((c, i) => {
    const p = players.find((q) => q.slot === i);
    return p ? card(p, !p.connected ? 'lost signal' : p === lead ? 'picks the game' : 'joined', picture((cv, t) => avatar(cv, p, t, false)), p.connected) : el('li', 'card empty');
  }));
  if (screen === 'menu') $('#games').replaceChildren(...GAMES.map((g) => {
    const d = el('li', 'map'), img = el('img'); img.src = g.cover; img.alt = '';
    if (!canPlay(g)) d.classList.add('gone');
    d.append(img, el('strong', '', g.name), el('small', '', g.blurb));
    return d;
  }));
  if (screen === 'results') {
    $('#winner').textContent = results.title; $('#winner').style.color = results.color;
    $('#ranks').replaceChildren(...results.ranks.map((r) => {
      const p = players.find((q) => q.pid === r.pid), first = r.place === 1;
      const d = card(r, `#${r.place}`, picture((cv, t) => (r.paint ? r.paint(cv, t, first) : p && avatar(cv, p, t, first))), first);
      d.append(el('small', '', r.note || ''), el('small', 'rd', !p?.bot && p?.ready ? 'ready' : ' '));
      return d;
    }));
  }
}

// ---- 60 steps a second for the game, then one drawing
let last = 0, acc = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  acc = Math.min(acc + ms - last, 100); last = ms;
  let steps = 0;
  while (acc >= 1000 / 60) { acc -= 1000 / 60; steps++; game?.step?.(); }
  if (!steps) return;
  if (game) game.draw?.(ms / 1000); else for (const f of paints) f(ms / 1000);
}
requestAnimationFrame(loop);
setInterval(() => { music(game ? game.tune?.() ?? null : MENU_TUNE, game?.tempo?.() ?? 1); pumpMusic(...audio()); }, 60);

// ---- sound and full screen need a click or key
const hint = () => { $('#hint').hidden = soundOn() && !!document.fullscreenElement; };
const wakeUp = () => { unlock(); if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); setTimeout(hint, 300); };
addEventListener('click', wakeUp);
addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'm' && !e.repeat) { setMusic(!musicOn()); push(); } if (e.key === 'f' || e.key === 'Enter') wakeUp(); });
document.addEventListener('fullscreenchange', hint);
const awake = () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); };
document.addEventListener('visibilitychange', awake); awake();
render();
if (import.meta.env.DEV || location.search.includes('debug')) window.snackbox = { players, get game() { return game?.debug; }, get match() { return game?.debug.match; }, get screen() { return screen; } };
