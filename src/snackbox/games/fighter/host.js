// The fighting game's TV side: choose a fighter, vote for a map, fight.
import { CONFIG, BTN } from './config.js';
import { CHARACTERS, charById } from './characters/index.js';
import { MAPS, mapById } from './maps.js';
import { TUNES } from './tunes.js';
import { Match } from './sim.js';
import { Bot } from './bot.js';
import { portrait, drawFighter, drawShot, drawBackdrop, drawPlatforms, drawMapPreview, INK } from './draw.js';
import { newPad, readPad, takePad } from '../../pad.js';
import { el, card, waitingFor } from '../../ui.js';
import { sfx } from '../../sfx.js';
import './fighter.css';

export default function create(ctx) {
  const root = ctx.root;
  root.innerHTML = `
    <section class="f-pick"><h2>Choose your fighter</h2><ul class="cards"></ul><p class="status"></p></section>
    <section class="f-map"><h2>Vote for a map</h2><ul class="f-maps"></ul><p class="status"></p></section>
    <canvas class="f-arena" role="img" aria-label="The fight"></canvas>`;
  const $ = (s) => root.querySelector(s);
  const off = new AbortController();
  let phase = 'pick', voteLeft = CONFIG.MAP_VOTE_SECONDS, match = null, painted = [];

  // What this game keeps about each player. char is remembered for the next round.
  const seats = new Map();
  const seat = (p) => seats.get(p.pid);
  const random = () => CHARACTERS[Math.floor(Math.random() * CHARACTERS.length)].id;
  function sit(p) {
    const mem = ctx.memory(p);
    seats.set(p.pid, { char: p.bot ? random() : mem.char || CHARACTERS[p.slot % CHARACTERS.length].id, locked: p.bot, vote: null, pad: newPad(), brain: p.bot ? new Bot() : null });
  }
  ctx.players.forEach(sit);
  const here = () => ctx.present().filter((p) => seats.has(p.pid));
  const short = () => here().length + ctx.players.filter((p) => p.bot).length < ctx.min;
  const all = (f) => here().length > 0 && here().every(f);

  function changed() {
    if (phase === 'map' && short()) phase = 'pick'; // someone left
    if (phase === 'pick' && !short() && all((p) => seat(p).locked)) { phase = 'map'; voteLeft = CONFIG.MAP_VOTE_SECONDS; }
    if (phase === 'map' && all((p) => seat(p).vote)) return startFight();
    render(); ctx.refresh();
  }

  function startFight() {
    const votes = here().map((p) => seat(p).vote).filter(Boolean);
    const count = (id) => votes.filter((v) => v === id).length;
    const top = Math.max(...MAPS.map((m) => count(m.id))), best = MAPS.filter((m) => count(m.id) === top);
    const list = ctx.players.filter((p) => seats.has(p.pid) && (p.bot || p.connected));
    match = new Match(mapById(best[Math.floor(Math.random() * best.length)].id), list.map((p) => ({ id: p.pid, name: p.name, color: p.color, char: charById(seat(p).char) })));
    for (const p of list) seat(p).pad = newPad();
    phase = 'fight'; ctx.immersive(true);
    render(); ctx.refresh();
  }

  function finish() {
    const rank = match.ranking();
    ctx.finish({
      title: `${rank[0].name} wins`, color: rank[0].color,
      ranks: rank.map((f) => ({
        pid: f.id, name: f.name, color: f.color, place: f.place,
        note: `${f.kos} ${f.kos === 1 ? 'KO' : 'KOs'}, ${Math.round(f.dealt)} damage`,
        paint: (cv, t, cheer) => portrait(cv, f.char, f.color, t, { cheer }),
      })),
    });
  }

  let built = '';
  function render() {
    root.dataset.phase = phase;
    if (phase === 'pick') $('.f-pick .status').textContent = short() ? `One more player needed. ${ctx.leader()?.name ?? 'The first player'} can add a computer player` : waitingFor(here().filter((p) => !seat(p).locked));
    if (phase === 'map') $('.f-map .status').textContent = `${Math.max(0, voteLeft)} seconds left`;
    const list = ctx.players.filter((p) => seats.has(p.pid));
    const key = JSON.stringify([phase, list.map((p) => { const s = seat(p); return [p.pid, p.name, p.connected, s.char, s.locked, s.vote]; })]);
    if (key === built) return;
    built = key; painted = [];
    if (phase === 'pick') $('.f-pick .cards').replaceChildren(...list.map((p) => {
      const s = seat(p), ch = charById(s.char), cv = el('canvas'); cv.width = 236; cv.height = 256;
      painted.push((t) => portrait(cv, ch, p.color, t, { cheer: s.locked }));
      const d = card(p, p.bot ? 'computer' : s.locked ? 'LOCKED IN' : 'choosing', cv, s.locked);
      d.append(el('em', '', ch.name), el('small', '', ch.tagline));
      return d;
    }));
    if (phase === 'map') $('.f-maps').replaceChildren(...MAPS.map((m) => {
      const d = el('li', 'map'), cv = el('canvas'), v = el('div', 'votes'); cv.width = 640; cv.height = 360; drawMapPreview(cv, m);
      for (const p of list) if (seat(p).vote === m.id) { const s = el('span', '', p.name); s.style.background = p.color; v.append(s); }
      d.append(cv, el('strong', '', m.name), el('small', '', m.blurb), v);
      return d;
    }));
  }

  // ---- the fight on canvas
  const cv = $('.f-arena'), c = cv.getContext('2d');
  const view = { x: 0, y: -150, z: 0 }, parts = [], pops = [];
  let W = 0, H = 0, shake = 0, lastCount = 0, tick = 0;
  const fit = () => { const r = Math.min(2, devicePixelRatio || 1), d = r * Math.min(1, 1920 / (innerWidth * r)); W = cv.width = Math.round(innerWidth * d); H = cv.height = Math.round(innerHeight * d); };
  addEventListener('resize', fit, { signal: off.signal }); fit();

  const spray = (x, y, n, color, sp, up = 0) => { for (let i = 0; i < n && parts.length < 500; i++) { const a = Math.random() * 6.3, v = sp * (0.3 + Math.random()); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - up, life: 14 + Math.random() * 22, color, s: 4 + Math.random() * 9 }); } };
  function onEvent(e) {
    sfx(e.type === 'spawn' ? 'join' : e.type, e);
    if (e.type === 'hit') { spray(e.x, e.y, 5 + e.power / 9, '#fff3b0', 4 + e.power / 14); spray(e.x, e.y, 5, e.color, 6); shake = Math.max(shake, Math.min(22, e.power / 8)); ctx.send(e.id, { buzz: Math.min(140, 25 + e.power) }); }
    if (e.type === 'block') spray(e.x, e.y, 6, '#ffffff', 5);
    if (e.type === 'break') { spray(e.x, e.y - 40, 40, '#ffffff', 12); shake = 14; }
    if (e.type === 'poof') spray(e.x, e.y, e.small ? 5 : 18, e.color, e.small ? 4 : 7);
    if (e.type === 'slam') { spray(e.x, e.y, 22, '#d8cfe8', 9, 3); shake = Math.max(shake, 10); }
    if (e.type === 'land') spray(e.x, e.y, 3, '#d8cfe8', 2, 1);
    if (e.type === 'jump' && e.x) spray(e.x, e.y, 3, '#d8cfe8', 2);
    if (e.type === 'ko') { spray(e.x, e.y, 80, e.color, 24); spray(e.x, e.y, 40, '#fff', 18); shake = 26; pops.push({ x: e.x, y: e.y, t: 70, text: 'KO!', color: e.color }); ctx.send(e.id, { buzz: 400 }); ctx.refresh(); }
    if (e.type === 'over') { sfx('win'); ctx.refresh(); }
  }

  function stepMatch() {
    const inputs = {};
    for (const f of match.fighters) {
      const p = ctx.players.find((q) => q.pid === f.id);
      if (p?.bot) inputs[f.id] = seat(p).brain.input(match, f);
      else if (p) inputs[f.id] = takePad(seat(p).pad);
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
    if (match.over && match.endDelay > 150) finish();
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

  render();
  return {
    // Someone joined after the game was picked. true = they are in.
    open: () => phase === 'pick', // a new player may take a computer player's place
    join(p) { if (phase !== 'pick') return false; sit(p); changed(); return true; },
    changed,
    message(p, d) {
      const s = seat(p);
      if (!s) return;
      if (d.i) return void readPad(s.pad, d.i);
      if (phase === 'pick') {
        if (d.char && !s.locked && CHARACTERS.some((ch) => ch.id === d.char)) { s.char = d.char; ctx.memory(p).char = d.char; }
        if (d.bots && p === ctx.leader()) {
          ctx.bots(d.bots);
          ctx.players.filter((q) => !seat(q)).forEach(sit);
          s.locked = false; // so the first computer player doesn't start the fight before the others are added
        }
        if ('lock' in d) { s.locked = !!d.lock; if (s.locked) sfx('ready'); }
      } else if (phase === 'map' && MAPS.some((m) => m.id === d.vote)) s.vote = d.vote;
      changed();
    },
    left(p) { const s = seat(p); if (s) s.pad = newPad(); },
    view(p) { // what this player's phone shows, null = not playing this round
      const s = seat(p), f = match?.fighters.find((q) => q.id === p.pid);
      if (!s || (phase === 'fight' && !f)) return null;
      if (phase === 'pick') return { phase, char: s.char, locked: s.locked, short: short(), bots: ctx.players.filter((q) => q.bot).length, waiting: here().filter((q) => !seat(q).locked).map((q) => q.name) };
      if (phase === 'map') return { phase, vote: s.vote };
      return { phase, stocks: f.stocks, place: f.stocks ? 0 : f.place };
    },
    second() { if (phase === 'map' && here().length) { if (--voteLeft <= 0) startFight(); else render(); } },
    step() { tick++; if (phase === 'fight') stepMatch(); },
    draw(t) { if (phase === 'fight') drawFight(); else for (const f of painted) f(t); },
    tune() { return phase !== 'fight' ? ctx.menuTune : match.over ? null : TUNES[match.map.id]; },
    tempo() { return phase === 'fight' && match.timeLeft <= 30 * 60 ? 1.18 : 1; },
    destroy() { off.abort(); },
    get debug() { return { phase, match, BTN, seats }; },
  };
}
