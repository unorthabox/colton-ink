// The TV page: owns the room, the screens and the fight.
import qrcode from 'qrcode-generator';
import { CONFIG, COLORS, BTN } from './config.js';
import { CHARACTERS, charById } from './characters/index.js';
import { MAPS, mapById } from './maps.js';
import { Match } from './sim.js';
import { Bot } from './bot.js';
import { hostRoom } from './net.js';
import { portrait, drawFighter, drawShot, drawBackdrop, drawPlatforms, drawMapPreview, INK } from './draw.js';
import { sfx, unlock, soundOn, audio } from './sfx.js';
import { music, setMusic, musicOn, pumpMusic } from './music.js';

const $ = (s) => document.querySelector(s);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const clean = (s) => String(s ?? '').replace(/[\p{C}]/gu, '').trim().slice(0, 12);
const BOT_NAMES = ['Mort', 'Grub', 'Dreg', 'Fang', 'Moss', 'Soot', 'Wart'];

const players = []; // {pid, name, slot, color, connected, bot, ready, char, locked, vote, input, seen, inMatch}
let screen = 'lobby', countdown = 0, voteLeft = 0, match = null, mapId = MAPS[0].id, relayUp = false;
const now = () => performance.now();

const humans = () => players.filter((p) => !p.bot);
const present = () => humans().filter((p) => p.connected);
const leader = () => present().sort((a, b) => a.order - b.order)[0];
let order = 0;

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
    c.fillStyle = '#fff6d0'; c.fillRect(0, 0, n + 4, n + 4); c.fillStyle = INK;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (qr.isDark(y, x)) c.fillRect(x + 2, y + 2, 1, 1);
    render();
  },
  down(tries) { relayUp = tries < 2 && relayUp; if (tries >= 2) relayUp = false; render(tries); },
  replaced() { $('#notice').textContent = 'This room moved to another tab.'; $('#notice').hidden = false; },
  join() {},
  leave(pid) { const p = players.find((q) => q.pid === pid); if (p) { p.connected = false; p.seen = now(); p.input = neutral(); update(); } },
  message(pid, d) {
    if (!d || typeof d !== 'object') return;
    let p = players.find((q) => q.pid === pid);
    if (d.hello !== undefined) return hello(pid, p, d);
    if (p) act(p, d);
  },
});
const neutral = () => ({ x: 0, y: 0, held: 0, pressed: 0 });

function hello(pid, p, d) {
  if (!p) {
    if (players.length >= CONFIG.MAX_PLAYERS) {
      const bot = !match && players.findLast((q) => q.bot);
      if (!bot) return net.kick(pid);
      players.splice(players.indexOf(bot), 1);
    }
    p = addPlayer({ pid });
    sfx('join');
  }
  p.connected = true; p.sent = '';
  p.name = clean(d.hello) || `Player ${p.slot + 1}`;
  update();
}
function addPlayer(extra) {
  const slot = [...COLORS.keys()].find((i) => !players.some((p) => p.slot === i));
  const p = { slot, color: COLORS[slot], connected: true, bot: false, ready: false, char: CHARACTERS[slot % CHARACTERS.length].id, locked: false, vote: null, input: neutral(), order: order++, name: '', ...extra };
  players.push(p);
  players.sort((a, b) => a.slot - b.slot);
  return p;
}
function addBot() {
  if (players.length >= CONFIG.MAX_PLAYERS) return;
  const name = BOT_NAMES.find((n) => !players.some((p) => p.name === n));
  addPlayer({ pid: 'bot' + order, bot: true, ready: true, locked: true, name, char: CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id });
}

function act(p, d) {
  if (Array.isArray(d.i)) { // controller: [x, y, buttons], x and y from -8 to 8
    const [x, y, held] = d.i.map((v) => Number(v) | 0), k = (v) => Math.max(-1, Math.min(1, v / 8));
    p.input = { x: k(x), y: k(y), held, pressed: p.input.pressed | (held & ~p.input.held) };
    return;
  }
  if ('ready' in d && (screen === 'lobby' || screen === 'results')) { p.ready = !!d.ready; if (p.ready) sfx('ready'); }
  if (d.menu && screen === 'results') return go('lobby'); // same room, so more people can join
  if (d.char && screen === 'pick' && !p.locked && CHARACTERS.some((c) => c.id === d.char)) p.char = d.char;
  if ('lock' in d && screen === 'pick') { p.locked = !!d.lock; if (p.locked) sfx('ready'); }
  if (d.vote && screen === 'map' && MAPS.some((m) => m.id === d.vote)) p.vote = d.vote;
  if (p === leader()) {
    if (d.bots === 1 && screen !== 'map' && screen !== 'fight') addBot();
    if (d.bots === -1 && screen !== 'map' && screen !== 'fight') { const b = players.findLast((q) => q.bot); if (b) players.splice(players.indexOf(b), 1); }
    if ('music' in d) setMusic(!!d.music);
    if (d.end && screen === 'fight') { match = null; go('lobby'); }
  }
  update();
}

// ---- flow: lobby > pick > map > fight > results > pick ...
function go(next) {
  screen = next; countdown = 0;
  for (const p of humans()) { p.ready = false; p.locked = false; p.vote = null; }
  if (next === 'map') voteLeft = CONFIG.MAP_VOTE_SECONDS;
  if (next === 'pick') for (const p of players) if (p.bot) p.char = CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id;
  update();
}

// Called after every change: move on when everyone is ready.
function update() {
  const here = present(), all = (f) => here.length > 0 && here.every(f);
  if (screen === 'lobby' || screen === 'results') {
    const set = all((p) => p.ready) && here.length + players.filter((p) => p.bot).length >= 2;
    if (set && !countdown) countdown = 3; else if (!set) countdown = 0;
  } else if (screen === 'pick' && all((p) => p.locked)) return go('map');
  else if (screen === 'map' && all((p) => p.vote)) return startFight();
  render();
}

setInterval(() => {
  let changed = false;
  for (const p of humans()) if (!p.connected && screen !== 'fight' && screen !== 'map' && now() - p.seen > 20000) { players.splice(players.indexOf(p), 1); changed = true; }
  if (countdown > 0) { countdown--; if (countdown === 0) return go('pick'); sfx('tick'); changed = true; }
  if (screen === 'map' && present().length && --voteLeft <= 0) return startFight();
  if (screen === 'map') changed = true;
  if (changed) update();
}, 1000);

function startFight() {
  const tally = MAPS.map((m) => [m.id, humans().filter((p) => p.vote === m.id).length]);
  const top = Math.max(...tally.map((t) => t[1])), best = tally.filter((t) => t[1] === top);
  mapId = best[Math.floor(Math.random() * best.length)][0];
  const list = players.filter((p) => p.bot || p.connected);
  for (const p of list) { p.brain = p.bot ? new Bot() : null; p.input = neutral(); }
  match = new Match(mapById(mapId), list.map((p) => ({ id: p.pid, name: p.name, color: p.color, char: charById(p.char) })));
  parts.length = 0; pops.length = 0; Object.assign(view, { x: 0, y: -150, z: 0 });
  lastCount = 0;
  go('fight');
}

// What each phone should show. Only sent when it changed.
function push() {
  const lead = leader(), bots = players.filter((p) => p.bot).length;
  for (const p of humans()) {
    if (!p.connected) continue;
    const f = match?.fighters.find((q) => q.id === p.pid);
    const v = { screen, name: p.name, color: p.color, leader: p === lead };
    if (screen === 'lobby' || screen === 'results') Object.assign(v, { ready: p.ready, waiting: present().filter((q) => !q.ready).map((q) => q.name), count: players.length, bots, countdown, music: musicOn() });
    if (screen === 'pick') Object.assign(v, { char: p.char, locked: p.locked, waiting: present().filter((q) => !q.locked).map((q) => q.name) });
    if (screen === 'map') v.vote = p.vote;
    if (screen === 'fight') Object.assign(v, f ? { stocks: f.stocks, place: f.stocks ? 0 : f.place } : { screen: 'wait' });
    if (screen === 'results') v.place = f?.place || 0;
    const s = JSON.stringify(v);
    if (s !== p.sent) { p.sent = s; net.to(p.pid, { view: v }); }
  }
}

// ---- screens
const portraits = []; // redrawn every frame: {cv, char, color, cheer}
function card(p, note, cls) {
  const d = el('li', `card ${cls || ''} ${p.connected ? '' : 'gone'}`); d.style.setProperty('--c', p.color);
  const cv = el('canvas'); cv.width = 236; cv.height = 256;
  portraits.push({ cv, char: charById(p.char), color: p.color, cheer: cls === 'on' });
  d.append(el('span', 'note', note), cv, el('strong', '', p.name));
  return d;
}
let builtKey = '';
function render(tries = 0) {
  push();
  document.body.dataset.screen = screen;
  $('#notice').hidden = relayUp || screen === 'fight';
  if (!relayUp) $('#notice').textContent = tries >= 3 ? 'Can\u2019t reach the game server, so phones can\u2019t join yet. Still trying.' : 'Opening a room\u2026';
  const n = players.length, here = present();
  const waiting = here.filter((p) => (screen === 'pick' ? !p.locked : screen === 'map' ? !p.vote : !p.ready)).map((p) => p.name);
  const waitText = waiting.length > 3 ? `Waiting for ${waiting.length} players` : `Waiting for ${waiting.join(', ')}`;
  if (screen === 'lobby') $('#status').textContent = countdown ? `Starting in ${countdown}` : !here.length ? 'Waiting for the first player' : n < 2 ? 'Need one more. Get a friend, or add a computer player from your phone' : waitText;
  if (screen === 'results') $('#again').textContent = countdown ? `Next fight in ${countdown}` : here.length ? waitText : '';
  if (screen === 'pick') $('#picktext').textContent = waitText;
  if (screen === 'map') $('#votetext').textContent = `${Math.max(0, voteLeft)} seconds left`;

  const key = JSON.stringify([screen, players.map((p) => [p.pid, p.name, p.char, p.ready, p.locked, p.vote, p.connected])]);
  if (key === builtKey) return;
  builtKey = key; portraits.length = 0;
  if (screen === 'lobby') $('#slots').replaceChildren(...COLORS.slice(0, CONFIG.MAX_PLAYERS).map((c, i) => {
    const p = players.find((q) => q.slot === i);
    return p ? card(p, p.bot ? 'computer' : !p.connected ? 'lost signal' : p.ready ? 'READY' : 'not ready', p.ready ? 'on' : '') : el('li', 'card empty');
  }));
  if (screen === 'pick') $('#picks').replaceChildren(...players.map((p) => {
    const d = card(p, p.bot ? 'computer' : p.locked ? 'LOCKED IN' : 'choosing', p.locked ? 'on' : ''), ch = charById(p.char);
    d.append(el('em', '', ch.name), el('small', '', ch.tagline));
    return d;
  }));
  if (screen === 'map') $('#maps').replaceChildren(...MAPS.map((m) => {
    const d = el('li', 'map'), cv = el('canvas'), v = el('div', 'votes'); cv.width = 640; cv.height = 360; drawMapPreview(cv, m);
    for (const p of humans()) if (p.vote === m.id) { const s = el('span', '', p.name); s.style.background = p.color; v.append(s); }
    d.append(cv, el('strong', '', m.name), el('small', '', m.blurb), v);
    return d;
  }));
  if (screen === 'results' && match) {
    const rank = match.ranking();
    $('#winner').textContent = `${rank[0].name} wins`;
    $('#winner').style.color = rank[0].color;
    $('#ranks').replaceChildren(...rank.map((f) => {
      const p = players.find((q) => q.pid === f.id);
      const d = card({ name: f.name, color: f.color, char: f.char.id, connected: true }, `#${f.place}`, f.place === 1 ? 'on' : '');
      d.append(el('small', '', `${f.kos} ${f.kos === 1 ? 'KO' : 'KOs'}, ${Math.round(f.dealt)} damage`), el('small', 'rd', p?.bot ? '' : p?.ready ? 'ready' : ' '));
      return d;
    }));
  }
}

// ---- the fight on canvas
const cv = $('#arena'), c = cv.getContext('2d');
const view = { x: 0, y: -150, z: 0 }, parts = [], pops = [];
let W = 0, H = 0, shake = 0, lastCount = 0, tick = 0;
const fit = () => { const d = Math.min(2, devicePixelRatio || 1) * Math.min(1, 1920 / (innerWidth * Math.min(2, devicePixelRatio || 1))); W = cv.width = Math.round(innerWidth * d); H = cv.height = Math.round(innerHeight * d); };
addEventListener('resize', fit); fit();

const spray = (x, y, n, color, sp, up = 0) => { for (let i = 0; i < n && parts.length < 500; i++) { const a = Math.random() * 6.3, v = sp * (0.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: 14 + Math.random() * 22, color, s: 4 + Math.random() * 9 }); } };
function onEvent(e) {
  sfx(e.type === 'spawn' ? 'join' : e.type, e);
  if (e.type === 'hit') { spray(e.x, e.y, 5 + e.power / 9, '#fff3b0', 4 + e.power / 14); spray(e.x, e.y, 5, e.color, 6); shake = Math.max(shake, Math.min(22, e.power / 8)); net.to(e.id, { buzz: Math.min(140, 25 + e.power) }); }
  if (e.type === 'block') spray(e.x, e.y, 6, '#ffffff', 5);
  if (e.type === 'break') { spray(e.x, e.y - 40, 40, '#ffffff', 12); shake = 14; }
  if (e.type === 'poof') spray(e.x, e.y, e.small ? 5 : 18, e.color, e.small ? 4 : 7);
  if (e.type === 'slam') { spray(e.x, e.y, 22, '#d8cfe8', 9, 3); shake = Math.max(shake, 10); }
  if (e.type === 'land') spray(e.x, e.y, 3, '#d8cfe8', 2, 1);
  if (e.type === 'jump' && e.x) spray(e.x, e.y, 3, '#d8cfe8', 2);
  if (e.type === 'ko') { spray(e.x, e.y, 80, e.color, 24); spray(e.x, e.y, 40, '#fff', 18); shake = 26; pops.push({ x: e.x, y: e.y, t: 70, text: 'KO!', color: e.color }); net.to(e.id, { buzz: 400 }); push(); }
  if (e.type === 'over') { sfx('win'); push(); }
}

function stepMatch() {
  const inputs = {};
  for (const f of match.fighters) {
    const p = players.find((q) => q.pid === f.id);
    if (p?.bot) inputs[f.id] = p.brain.input(match, f);
    else if (p) { inputs[f.id] = { ...p.input }; p.input.pressed = 0; }
  }
  match.step(inputs).forEach(onEvent);
  const sec = Math.ceil(match.countdown / 60);
  if (sec !== lastCount) { if (sec > 0 && sec < 4) sfx('tick'); lastCount = sec; }
  for (const p of parts) { p.x += p.vx; p.y += p.vy; p.vy += 0.25; p.vx *= 0.95; p.life--; }
  for (let i = parts.length; i--;) if (parts[i].life <= 0) parts.splice(i, 1);
  for (const p of pops) p.t--;
  for (let i = pops.length; i--;) if (pops[i].t <= 0) pops.splice(i, 1);
  shake *= 0.86;
  moveCamera();
  if (match.over && match.endDelay > 150) go('results');
}

function moveCamera() {
  const B = match.map.blast, live = match.fighters.filter((f) => f.stocks > 0 && f.state !== 'dead');
  if (!live.length) return;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  let l = 1e9, r = -1e9, t = 1e9, b = -1e9;
  for (const f of live) { const x = cl(f.x, B.l + 250, B.r - 250), y = cl(f.y, B.t + 450, 230); l = Math.min(l, x); r = Math.max(r, x); t = Math.min(t, y - f.h); b = Math.max(b, y); }
  const w = Math.max(1050, r - l + 400), h = Math.max(620, b - t + 420);
  const z = Math.min(W / w, H / h); // screen pixels per game unit; zoom out faster than in
  view.z = view.z ? view.z + (z - view.z) * (z < view.z ? 0.08 : 0.04) : z;
  view.x += ((l + r) / 2 - view.x) * 0.08; view.y += ((t + b) / 2 + 85 - view.y) * 0.08;
}

const PIXEL = '700 SIZEpx "Pixelify Sans Variable", monospace', PLAIN = '800 SIZEpx "Hanken Grotesk Variable", sans-serif';
function label(text, x, y, size, color, align = 'center', max, font = PLAIN) {
  c.font = font.replace('SIZE', size); c.textAlign = align; c.lineJoin = 'miter'; c.miterLimit = 2;
  c.lineWidth = size * 0.26; c.strokeStyle = INK; c.strokeText(text, x, y, max); c.fillStyle = color; c.fillText(text, x, y, max);
}

function drawFight() {
  const z = view.z || W / 1600, u = H / 1080, v = { x: view.x + (Math.random() - 0.5) * shake, y: view.y + (Math.random() - 0.5) * shake, z };
  drawBackdrop(c, match.map, v, W, H, tick);
  c.save();
  c.translate(W / 2 - v.x * z, H / 2 - v.y * z); c.scale(z, z);
  drawPlatforms(c, match.platforms, match.map, tick);
  for (const s of match.shots) drawShot(c, s, tick);
  for (const f of match.fighters) drawFighter(c, f, tick);
  for (const p of parts) { c.fillStyle = p.color; const s = p.s * Math.min(1, p.life / 14); c.fillRect(p.x - s / 2, p.y - s / 2, s, s); }
  c.restore();

  const sx = (x) => (x - v.x) * z + W / 2, sy = (y) => (y - v.y) * z + H / 2;
  for (const f of match.fighters) {
    if (f.stocks <= 0 || f.state === 'dead') continue;
    const x = sx(f.x), y = sy(f.y - f.h) - 16 * u, m = 46 * u;
    if (x < 0 || x > W || y < 0 || y > H - 40 * u) { // off screen: point at them
      const px = Math.max(m, Math.min(W - m, x)), py = Math.max(m, Math.min(H - 220 * u, y));
      c.fillStyle = INK; c.fillRect(px - 30 * u, py - 30 * u, 60 * u, 60 * u); c.fillStyle = f.color; c.fillRect(px - 24 * u, py - 24 * u, 48 * u, 48 * u);
      label(f.name[0] || '?', px, py + 14 * u, 40 * u, '#fff');
    } else label(f.name, x, y, 26 * u, f.color);
  }
  for (const p of pops) label(p.text, Math.max(140 * u, Math.min(W - 140 * u, sx(p.x))), Math.max(140 * u, Math.min(H - 260 * u, sy(p.y))), (90 + p.t) * u, p.color, 'center', W, PIXEL);

  // damage cards
  const n = match.fighters.length, cw = Math.min(300 * u, (W - 40 * u) / n), x0 = (W - cw * n) / 2, ch = 108 * u, y0 = H - ch - 18 * u;
  match.fighters.forEach((f, i) => {
    const x = x0 + i * cw + 6 * u, w = cw - 12 * u, out = f.stocks <= 0;
    c.globalAlpha = out ? 0.45 : 1;
    c.fillStyle = INK; c.fillRect(x, y0, w, ch); c.fillStyle = f.color; c.fillRect(x, y0, w, 8 * u);
    c.save(); c.beginPath(); c.rect(x, y0 - 40 * u, w, ch + 40 * u); c.clip();
    label(f.name, x + 12 * u, y0 + 38 * u, 25 * u, f.color, 'left', w - 24 * u);
    c.restore();
    const d = f.damage, heat = Math.min(1, d / 150), j = f.flash ? (Math.random() - 0.5) * 8 * u : 0;
    label(out ? 'OUT' : `${Math.round(d)}%`, x + 12 * u + j, y0 + 90 * u + j, 50 * u, out ? '#a99fc0' : `rgb(255,${Math.round(246 - 180 * heat)},${Math.round(208 - 160 * heat)})`, 'left');
    for (let s = 0; s < f.stocks; s++) { c.fillStyle = f.color; c.fillRect(x + w - (18 + s * 20) * u - 6 * u, y0 + 70 * u, 14 * u, 20 * u); }
    c.globalAlpha = 1;
  });
  const t = Math.max(0, Math.ceil(match.timeLeft / 60));
  label(`${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, W / 2, 62 * u, 48 * u, t <= 30 ? '#ff4d5e' : '#fff6d0');
  if (match.countdown > 0) label(match.countdown > 180 ? 'Get ready' : String(Math.ceil(match.countdown / 60)), W / 2, H * 0.42, 190 * u, '#ffd23e', 'center', W, PLAIN);
  else if (match.frame < 250) label('Fight!', W / 2, H * 0.42, 210 * u, '#ffd23e', 'center', W, PIXEL);
  if (match.over) label(match.timeLeft <= 0 ? 'Time!' : 'Game!', W / 2, H * 0.42, 230 * u, '#ffd23e', 'center', W, PIXEL);
}

let last = 0, acc = 0;
function loop(ms) {
  requestAnimationFrame(loop);
  acc = Math.min(acc + ms - last, 100); last = ms;
  let steps = 0;
  while (acc >= 1000 / 60) { acc -= 1000 / 60; tick++; steps++; if (screen === 'fight') stepMatch(); }
  if (!steps) return;
  if (screen === 'fight') drawFight(); else for (const p of portraits) portrait(p.cv, p.char, p.color, ms / 1000, p);
}
requestAnimationFrame(loop);

// ---- music: one tune for the menus, one per map, faster near the end
setInterval(() => {
  if (screen !== 'fight') music('menu');
  else music(match.over ? null : match.map.id, match.timeLeft <= 30 * 60 ? 1.18 : 1);
  pumpMusic(...audio());
}, 60);

// ---- sound and full screen need a click or key
const hint = () => { $('#hint').hidden = soundOn() && !!document.fullscreenElement; };
const wakeUp = () => { unlock(); if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); setTimeout(hint, 300); };
addEventListener('click', wakeUp);
addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'm' && !e.repeat) { setMusic(!musicOn()); push(); } if (e.key === 'f' || e.key === 'Enter') wakeUp(); });
document.addEventListener('fullscreenchange', hint);
navigator.wakeLock?.request('screen').catch(() => {});
document.addEventListener('visibilitychange', () => { if (!document.hidden) navigator.wakeLock?.request('screen').catch(() => {}); });
render();
if (import.meta.env.DEV || location.search.includes('debug')) window.snackbox = { players, get match() { return match; }, get screen() { return screen; }, BTN };
