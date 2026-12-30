// Pixel art drawing. Characters are strings of letters, one letter per pixel,
// the same way the knight on the home page is made.
export const INK = '#150f1f';
export const PX = 5; // game units per art pixel

const shade = (hex, k) => '#' + [1, 3, 5].map((i) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * k))).toString(16).padStart(2, '0')).join('');
const bank = new Map();
const image = (src) => { if (!bank.has(src)) { const i = new Image(); i.src = src; bank.set(src, i); } return bank.get(src); };

// One frame as a small canvas with an outline in the player's colour.
function frame(char, color, leg, white) {
  const key = [char.id, color, leg, white].join();
  if (bank.has(key)) return bank.get(key);
  const { art } = char, rows = [...art.body, ...(art.legs ? art.legs[leg] : [])];
  const colors = { ...art.colors, p: color, P: shade(color, 0.72) };
  const cv = document.createElement('canvas');
  cv.width = Math.max(...rows.map((r) => r.length)) + 2; cv.height = rows.length + 2;
  const c = cv.getContext('2d');
  const put = (dx, dy, k) => rows.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') { c.fillStyle = k || (white ? '#fff' : colors[q] || '#f0f'); c.fillRect(i + 1 + dx, j + 1 + dy, 1, 1); } }));
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(dx, dy, color);
  put(0, 0);
  bank.set(key, cv);
  return cv;
}

// Draws a character with its feet at x, y. scale 1 = fight size.
export function drawChar(c, char, color, { x, y, face = 1, leg = 0, rot = 0, sx = 1, sy = 1, white = false, scale = 1, pose = 'idle' }) {
  c.save();
  c.translate(x, y); c.scale(face * scale, scale);
  c.translate(0, -char.h / 2); c.rotate(rot); c.scale(sx, sy); c.translate(0, char.h / 2);
  c.imageSmoothingEnabled = false;
  if (char.images) {
    const img = image(char.images[pose] || char.images.idle);
    if (img.complete && img.naturalWidth) { const h = char.h * (char.imageScale || 1.15); c.drawImage(img, -h * img.naturalWidth / img.naturalHeight / 2, -h, h * img.naturalWidth / img.naturalHeight, h); }
  } else {
    const f = frame(char, color, leg, white);
    c.drawImage(f, -f.width * PX / 2, -f.height * PX + PX, f.width * PX, f.height * PX);
  }
  c.restore();
}

// A still or bobbing character for cards and menus.
export function portrait(cv, char, color, t = 0, { cheer = false } = {}) {
  const c = cv.getContext('2d');
  c.clearRect(0, 0, cv.width, cv.height);
  const s = Math.min(cv.width / 118, cv.height / 128);
  const hop = cheer ? Math.abs(Math.sin(t * 6)) * 14 : 0, b = cheer ? 0 : Math.sin(t * 4) * 0.02;
  drawChar(c, char, color, { x: cv.width / 2, y: cv.height - 10 * s - hop * s, scale: s, sy: 1 + b, sx: 1 - b, leg: hop > 5 ? 3 : 0 });
}

function sword(c, f, t) { // knight's blade follows the active hit
  const m = f.move; let a = -0.9;
  if (m && m.hits.length) { const h = m.hits[0], u = Math.max(0, Math.min(1, (f.mf - h.from + 4) / (h.to - h.from + 5))); const to = Math.atan2(h.y + 42, h.x || 1); a = to - 1.7 + u * 2.4; }
  c.save(); c.translate(f.x + 14 * f.face, f.y - 38); c.scale(f.face, 1); c.rotate(a);
  c.fillStyle = INK; c.fillRect(-5, -9, 92, 18);
  c.fillStyle = '#8a4f10'; c.fillRect(0, -4, 14, 8);
  c.fillStyle = '#ffd23e'; c.fillRect(12, -10, 7, 20);
  c.fillStyle = '#dbe3ee'; c.fillRect(19, -4, 63, 8);
  c.fillStyle = '#fff'; c.fillRect(70, -4, 12, 8);
  c.restore();
}

export function drawFighter(c, f, frameNo) {
  if (f.stocks <= 0 || f.state === 'dead') return;
  if (f.invuln > 20 && f.state !== 'ledge' && frameNo % 8 < 4 && f.state !== 'attack') c.globalAlpha = 0.45;
  let leg = 0, rot = 0, sx = 1, sy = 1, pose = 'idle';
  const run = f.ground && Math.abs(f.vx) > 1.2;
  if (!f.ground) { leg = 3; pose = 'jump'; sy = 1 + Math.min(0.16, Math.abs(f.vy) * 0.008); sx = 2 - sy; }
  else if (run) { leg = 1 + (Math.floor(frameNo / 7) % 2); rot = 0.07; pose = 'run'; } else { sy = 1 + Math.sin(frameNo * 0.09 + f.x) * 0.02; }
  if (f.state === 'attack') {
    pose = f.moveKey.includes('special') ? 'special' : 'attack';
    const h = f.move.hits[0];
    if (h) {
      const wind = f.mf < h.from, on = f.mf >= h.from && f.mf <= h.to + 3, lean = Math.abs(h.x) > 30 ? 1 : 0;
      if (wind) { rot = -0.18 * lean; sy = 0.9; sx = 1.1; } else if (on) { rot = 0.3 * lean; sx = lean ? 1.22 : 0.9; sy = lean ? 0.92 : 1.15; }
      if (f.moveKey === 'nair' || (h.r > 80 && on)) rot = f.mf * 0.45;
    } else if (f.move.shot) { const d = f.mf - f.move.shot.at; rot = d < 0 ? -0.2 : d < 8 ? 0.2 : 0; }
  } else if (f.state === 'hurt') { rot = f.stun > 14 ? -frameNo * 0.22 : -0.35; leg = 3; pose = 'hurt'; }
  else if (f.state === 'roll' || (f.state === 'dodge' && f.t < 20)) { rot = f.t * 0.3 * (f.state === 'roll' ? -1 : 1); c.globalAlpha = 0.6; }
  else if (f.state === 'helpless') { rot = Math.sin(frameNo * 0.2) * 0.12; c.globalAlpha = 0.75; }
  else if (f.state === 'land') { sy = 0.8; sx = 1.15; } else if (f.state === 'broken') { rot = Math.sin(frameNo * 0.15) * 0.2; pose = 'hurt'; }
  const shake = f.lag > 0 && f.state === 'hurt' ? (frameNo % 2 ? 4 : -4) : 0;
  if (f.char.weapon === 'sword' && f.state !== 'roll') sword(c, f, frameNo);
  drawChar(c, f.char, f.color, { x: Math.round(f.x + shake), y: Math.round(f.y), face: f.face, leg, rot, sx, sy, white: f.flash > 4, pose });
  c.globalAlpha = 1;

  if (f.state === 'attack') for (const h of f.move.hits) if (f.mf >= h.from && f.mf <= h.to + 2) burst(c, f.x + h.x * f.face, f.y + h.y, h.r, f.color, f.mf * 0.5);
  if (f.state === 'shield') {
    const r = (f.h * 0.5 + 14) * (0.45 + 0.55 * f.shield / 50);
    c.fillStyle = f.color; c.globalAlpha = 0.4; pixelDisc(c, f.x, f.y - f.h / 2, r); c.globalAlpha = 1;
  }
  if (f.state === 'broken') for (let i = 0; i < 3; i++) { c.fillStyle = '#ffd23e'; c.fillRect(f.x + Math.cos(frameNo * 0.12 + i * 2.1) * 34 - 4, f.y - f.h - 18 + Math.sin(frameNo * 0.12 + i * 2.1) * 8, 9, 9); }
}

const pixelDisc = (c, x, y, r) => { for (let j = -r; j < r; j += PX) { const w = Math.round(Math.sqrt(Math.max(0, r * r - j * j)) / PX) * PX; c.fillRect(x - w, y + j, w * 2, PX); } };
function burst(c, x, y, r, color, a) {
  for (let i = 0; i < 14; i++) {
    const g = a + i * 0.24, fade = i / 14;
    c.fillStyle = fade > 0.72 ? '#fff' : fade > 0.4 ? '#fff3b0' : color;
    const s = 4 + fade * 10;
    c.fillRect(x + Math.cos(g) * r * 0.86 - s / 2, y + Math.sin(g) * r * 0.86 - s / 2, s, s);
  }
}

export function drawShot(c, s, frameNo) {
  const r = s.r + 4;
  c.fillStyle = INK; pixelDisc(c, s.x, s.y, r + 4);
  c.fillStyle = s.color; pixelDisc(c, s.x, s.y, r);
  c.fillStyle = '#fff'; pixelDisc(c, s.x + 3 * Math.sin(frameNo * 0.4), s.y, r * 0.5);
}

// ---- maps
const THEMES = {
  hall: { wall: '#3a2f4d', dark: '#322844', line: '#2a2139', floor: '#7d7296', floorLo: '#5a5072', top: '#b3a7cc', glow: '#ffb04a' },
  night: { wall: '#27294f', dark: '#1f2145', line: '#1a1b3a', floor: '#5d6883', floorLo: '#434c66', top: '#aebace', glow: '#8fe8ff' },
  forge: { wall: '#46232c', dark: '#3a1c26', line: '#2e141e', floor: '#8a4a3a', floorLo: '#63322c', top: '#ff9a4a', glow: '#ff5a1e' },
};
const rnd = (i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5) % 1;
const walls = new Map();
function wall(theme) { // a tile of stone courses
  if (walls.has(theme)) return walls.get(theme);
  const T = THEMES[theme], cv = document.createElement('canvas'); cv.width = 96; cv.height = 64;
  const c = cv.getContext('2d');
  c.fillStyle = T.line; c.fillRect(0, 0, 96, 64);
  for (let j = 0; j < 8; j++) for (let i = -1; i < 6; i++) {
    c.fillStyle = rnd(j * 9 + ((i + 6) % 6)) > 0.7 ? T.dark : T.wall;
    c.fillRect(i * 16 + (j % 2 ? 8 : 0) + 0.0, j * 8, 15, 7);
  }
  walls.set(theme, cv);
  return cv;
}

// view = {x, y, z} camera centre and zoom, W and H = screen size
export function drawBackdrop(c, map, view, W, H, frameNo) {
  const T = THEMES[map.theme];
  c.imageSmoothingEnabled = false;
  const s = 5 * Math.max(0.6, view.z), w = 96 * s, h = 64 * s;
  const ox = ((-view.x * view.z * 0.35) % w + w) % w, oy = ((-view.y * view.z * 0.35) % h + h) % h;
  for (let x = ox - w; x < W; x += w) for (let y = oy - h; y < H; y += h) c.drawImage(wall(map.theme), Math.floor(x), Math.floor(y), Math.ceil(w) + 1, Math.ceil(h) + 1);
  // far windows or fires
  c.save();
  c.translate(W / 2 - view.x * view.z * 0.55, H / 2 - view.y * view.z * 0.55); c.scale(view.z, view.z);
  for (let i = -3; i <= 3; i++) {
    const x = i * 420, y = -330;
    c.fillStyle = INK; c.fillRect(x - 45, y - 90, 90, 190); c.fillRect(x - 30, y - 110, 60, 20);
    c.fillStyle = map.theme === 'night' ? '#3b4a8c' : map.theme === 'forge' ? '#7a2b1e' : '#4c3f78'; c.fillRect(x - 35, y - 80, 70, 170); c.fillRect(x - 20, y - 100, 40, 20);
    c.fillStyle = map.theme === 'forge' ? '#ff8a2a' : '#fff6d0';
    if (map.theme === 'forge') for (let k = 0; k < 4; k++) c.fillRect(x - 35 + k * 18, y + 60 - rnd(i * 9 + k + Math.floor(frameNo / 9)) * 50, 16, 80 - 50); else for (let k = 0; k < 4; k++) c.fillRect(x - 25 + rnd(i * 7 + k) * 45, y - 70 + rnd(i * 5 + k) * 110, 5, 5);
    c.fillStyle = INK; c.fillRect(x - 5, y - 100, 10, 200); c.fillRect(x - 40, y - 5, 80, 10);
  }
  c.restore();
}

export function drawPlatforms(c, platforms, map, frameNo) {
  const T = THEMES[map.theme];
  if (map.theme === 'forge') {
    for (let x = -1900; x < 1900; x += 40) { const y = 430 + Math.sin(frameNo * 0.04 + x * 0.01) * 14; c.fillStyle = '#ff5a1e'; c.fillRect(x, y, 41, 700); c.fillStyle = '#ffd23e'; c.fillRect(x, y, 41, 10); }
  }
  platforms.forEach((p, n) => {
    c.fillStyle = INK; c.fillRect(p.x - 6, p.y - 6 + (p.solid ? 0 : 0), p.w + 12, p.h + 12);
    c.fillStyle = T.floorLo; c.fillRect(p.x, p.y, p.w, p.h);
    const bh = p.solid ? 40 : p.h, bw = 80;
    for (let j = 0; j * bh < p.h; j++) for (let x = j % 2 ? -bw / 2 : 0, i = 0; x < p.w; x += bw, i++) {
      const x0 = Math.max(0, x), x1 = Math.min(p.w, x + bw - 5), h = Math.min(bh - 5, p.h - j * bh);
      if (x1 <= x0) continue;
      c.fillStyle = rnd(n * 31 + j * 7 + i) > 0.65 ? T.floorLo : T.floor; c.fillRect(p.x + x0, p.y + j * bh, x1 - x0, h);
    }
    c.fillStyle = T.top; c.fillRect(p.x, p.y, p.w, 7);
  });
}

// Little preview for the map vote.
export function drawMapPreview(cv, map) {
  const c = cv.getContext('2d'), z = cv.width / 2300;
  drawBackdrop(c, map, { x: 0, y: -120, z }, cv.width, cv.height, 0);
  c.save(); c.translate(cv.width / 2, cv.height / 2 + 120 * z); c.scale(z, z);
  drawPlatforms(c, [...map.solids.map((s) => ({ ...s, solid: true })), ...map.platforms.map((p) => ({ ...p, h: 22 }))], map, 0);
  c.restore();
}
