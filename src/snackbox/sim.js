// The fight itself. No drawing, no network: step(inputs) 60 times a second, read fighters and events.
import { BTN, CONFIG } from './config.js';

const LEDGE_GRAB = 46;
const BUFFER = 7; // frames a press is remembered while you are busy
const rad = d => d * Math.PI / 180;
export const NEUTRAL = { x: 0, y: 0, held: 0, pressed: 0 };

export class Match {
  // entrants: [{ id, name, color, char }]
  constructor(map, entrants, { stocks = CONFIG.STOCKS, seconds = CONFIG.MATCH_SECONDS, countdown = 200, rng = Math.random } = {}) {
    this.map = map; this.rng = rng;
    this.frame = 0; this.countdown = countdown; this.timeLeft = seconds * 60;
    this.over = false; this.endDelay = 0; this.events = []; this.shots = [];
    this.platforms = [
      ...map.solids.map(s => ({ ...s, solid: true, dx: 0, dy: 0 })),
      ...map.platforms.map(p => ({ ...p, bx: p.x, by: p.y, h: 22, solid: false, dx: 0, dy: 0 })),
    ];
    const n = entrants.length;
    this.fighters = entrants.map((e, i) => {
      const spot = this.spawnSpot(n === 1 ? 0.5 : i / (n - 1));
      return {
        ...e, w: e.char.w, h: e.char.h,
        x: spot.x, y: spot.y, vx: 0, vy: 0, kx: 0, ky: 0,
        face: spot.x > 0 ? -1 : 1, ground: spot.p, jumps: e.char.jumps, damage: 0, stocks,
        state: 'free', t: 0, move: null, mf: 0, hitIds: new Set(), lag: 0, stun: 0, shield: 50, invuln: 0,
        buf: {}, dropT: 0, ledge: null, ledgeCd: 0, usedUp: false, dodged: false, fast: false, lastHit: null, lastHitAt: -9999,
        kos: 0, falls: 0, dealt: 0, place: 0, flash: 0,
      };
    });
  }

  // Spreads players over the solid floors, left to right.
  spawnSpot(u) {
    const s = this.map.solids, total = s.reduce((a, b) => a + b.w - 160, 0);
    let d = u * total;
    for (const [i, b] of s.entries()) {
      if (d <= b.w - 160 || i === s.length - 1) return { x: b.x + 80 + d, y: b.y, p: this.platforms[i] };
      d -= b.w - 160;
    }
  }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  get alive() { return this.fighters.filter(f => f.stocks > 0); }

  step(inputs) {
    this.events = [];
    this.frame++;
    this.movePlatforms();
    if (this.countdown > 0) {
      this.countdown--;
      if (this.countdown === 0) this.emit('go');
      return this.events;
    }
    for (const f of this.fighters) {
      if (f.stocks <= 0) continue;
      this.stepFighter(f, this.over ? NEUTRAL : inputs[f.id] || NEUTRAL);
    }
    this.pushApart();
    this.meleeHits();
    this.stepShots();
    for (const f of this.fighters) if (f.stocks > 0 && f.state !== 'dead') this.checkBlast(f);
    if (!this.over) {
      this.timeLeft--;
      if (this.alive.length <= 1 || this.timeLeft <= 0) this.finish();
    } else this.endDelay++;
    return this.events;
  }

  finish() {
    this.over = true;
    // Whoever is left is ranked by lives, then by lowest damage.
    const left = this.alive.sort((a, b) => b.stocks - a.stocks || a.damage - b.damage);
    left.forEach((f, i) => { f.place = i + 1; });
    this.emit('over');
  }
  ranking() { return [...this.fighters].sort((a, b) => a.place - b.place); }

  movePlatforms() {
    for (const p of this.platforms) {
      if (!p.move) continue;
      const a = Math.sin(this.frame / p.move.period * Math.PI * 2);
      const nx = p.bx + p.move.dx * a, ny = p.by + p.move.dy * a;
      p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
    }
  }

  stepFighter(f, inp) {
    const c = f.char;
    for (const b of [1, 2, 4, 8]) {
      if (inp.pressed & b) f.buf[b] = BUFFER; else if (f.buf[b] > 0) f.buf[b]--;
    }
    if (f.ground) { f.x += f.ground.dx; f.y = f.ground.y; }
    if (f.lag > 0) { f.lag--; return; }
    if (f.invuln > 0) f.invuln--;
    if (f.flash > 0) f.flash--;
    if (f.ledgeCd > 0) f.ledgeCd--;
    if (f.dropT > 0) f.dropT--;
    if (f.state !== 'shield' && f.shield < 50) f.shield = Math.min(50, f.shield + 0.12);
    f.t++;

    const take = b => { if (f.buf[b] > 0) { f.buf[b] = 0; return true; } return false; };
    let grav = c.gravity, control = false;

    switch (f.state) {
      case 'dead':
        if (f.t > 75) this.respawn(f);
        return;

      case 'free':
        control = true;
        if (this.startAction(f, inp, take)) control = false;
        break;

      case 'attack': {
        const m = f.move; f.mf++;
        if (m.float !== undefined) grav *= m.float;
        for (const v of m.vel || []) if (v.at === f.mf) {
          if (v.x !== null) f.vx = v.x * f.face;
          if (v.y !== null) { f.vy = v.y; if (v.y < 0) f.ground = null; }
        }
        if (m.teleport && m.teleport.at === f.mf) {
          const l = Math.hypot(inp.x, inp.y), ux = l > 0.3 ? inp.x / l : 0, uy = l > 0.3 ? inp.y / l : -1;
          this.emit('poof', { x: f.x, y: f.y - f.h / 2, color: f.color });
          this.teleport(f, ux * m.teleport.dist, uy * m.teleport.dist);
          this.emit('poof', { x: f.x, y: f.y - f.h / 2, color: f.color });
        }
        if (m.invuln && f.mf >= m.invuln[0] && f.mf <= m.invuln[1]) f.invuln = Math.max(f.invuln, 1);
        if (m.shot && m.shot.at === f.mf) this.fire(f, m.shot);
        if (!f.ground && !m.vel) f.vx += (inp.x * c.air - f.vx) * 0.05;
        if (f.ground) f.vx *= m.vel ? 0.94 : 0.8;
        if (f.mf >= m.total) this.free(f, m.helpless && !f.ground ? 'helpless' : 'free');
        break;
      }

      case 'land': // recovery frames after a slam or a helpless fall
        f.vx *= 0.8;
        if (f.t > 14) this.free(f);
        break;

      case 'helpless':
        f.vx += (inp.x * c.air * 0.8 - f.vx) * 0.08;
        if (f.ground) { this.free(f, 'land'); }
        break;

      case 'hurt':
        f.stun--;
        f.vx += inp.x * 0.12;
        if (f.stun <= 0) this.free(f);
        break;

      case 'shield':
        f.vx *= 0.8; f.shield -= 0.14;
        if (!f.ground) { this.free(f); break; }
        if (f.shield <= 0) { this.breakShield(f); break; }
        if (Math.abs(inp.x) > 0.6 && f.t > 3) {
          f.state = 'roll'; f.t = 0; f.face = -Math.sign(inp.x); f.vx = Math.sign(inp.x) * 13; f.invuln = 16;
          this.emit('whoosh');
        } else if (take(BTN.JUMP)) { f.state = 'free'; this.jump(f); }
        else if (!(inp.held & BTN.SHIELD) && f.t > 6) this.free(f);
        break;

      case 'roll':
        f.vx *= 0.94;
        if (f.t > 24) this.free(f);
        break;

      case 'dodge':
        grav *= 0.35; f.vx *= 0.95; f.vy *= 0.92;
        if (f.t > 28) this.free(f);
        break;

      case 'broken':
        f.vx *= 0.8;
        if (f.t > 150) { f.shield = 30; this.free(f); }
        break;

      case 'ledge': {
        const L = f.ledge;
        f.x = L.x - L.side * -(f.w / 2 + 2); f.y = L.y + f.h * 0.75; f.vx = f.vy = 0;
        const off = inp.y > 0.6 || inp.x * L.side > 0.6;
        if (take(BTN.JUMP) || take(BTN.ATTACK) || take(BTN.SPECIAL) || take(BTN.SHIELD) || ((inp.y < -0.5 || inp.x * -L.side > 0.6) && f.t > 10)) {
          this.free(f); f.vy = -c.gravity * 20; f.vx = -L.side * 4.5; f.ledgeCd = 40; f.invuln = 14;
          this.emit('jump');
        } else if ((off && f.t > 10) || f.t > 200) { this.free(f); f.ledgeCd = 40; }
        else return;
        break;
      }
    }

    if (control) {
      if (f.ground) {
        const run = Math.abs(inp.x) > 0.15 ? inp.x * c.run : 0;
        f.vx += (run - f.vx) * (run ? 0.22 : 0.28);
        if (Math.abs(inp.x) > 0.2) f.face = Math.sign(inp.x);
        if (inp.y > 0.75 && !f.ground.solid) { f.ground = null; f.dropT = 14; f.vy = 3; }
      } else {
        if (Math.abs(inp.x) > 0.15) f.vx += (inp.x * c.air - f.vx) * 0.09; else f.vx *= 0.985;
        if (inp.y > 0.75 && f.vy > 0) f.fast = true;
        if (f.vy < -4 && !(inp.held & BTN.JUMP) && f.jumpCut) { f.vy *= 0.62; f.jumpCut = false; }
      }
    }
    this.physics(f, grav, inp);
  }

  startAction(f, inp, take) {
    const airborne = !f.ground;
    if (take(BTN.SHIELD)) {
      if (!airborne) { f.state = 'shield'; f.t = 0; return true; }
      if (!f.dodged) {
        f.state = 'dodge'; f.t = 0; f.dodged = true; f.invuln = 20;
        if (Math.hypot(inp.x, inp.y) > 0.4) { f.vx = inp.x * 11; f.vy = inp.y * 11; }
        this.emit('whoosh'); return true;
      }
    } else if (!airborne && inp.held & BTN.SHIELD && f.shield > 12) { f.state = 'shield'; f.t = 0; return true; }
    const horiz = Math.abs(inp.x) > 0.45 && Math.abs(inp.x) >= Math.abs(inp.y);
    const up = !horiz && inp.y < -0.45, down = !horiz && inp.y > 0.45;
    if (take(BTN.SPECIAL)) {
      const k = horiz ? 'sspecial' : up ? 'uspecial' : down ? 'dspecial' : 'nspecial';
      if (k !== 'uspecial' || !f.usedUp) {
        if (k === 'uspecial') f.usedUp = true;
        return this.attack(f, k, inp);
      }
    }
    if (take(BTN.ATTACK)) {
      const k = airborne ? (horiz ? 'fair' : up ? 'uair' : down ? 'dair' : 'nair') : (horiz ? 'side' : up ? 'up' : down ? 'down' : 'jab');
      return this.attack(f, k, inp);
    }
    if (take(BTN.JUMP)) this.jump(f);
    return false;
  }

  attack(f, key, inp) {
    if (Math.abs(inp.x) > 0.3) f.face = Math.sign(inp.x);
    f.state = 'attack'; f.move = f.char.moves[key]; f.moveKey = key; f.mf = 0; f.t = 0; f.hitIds.clear(); f.fast = false;
    this.emit('swing', { heavy: f.move.total > 34 });
    return true;
  }

  jump(f) {
    if (f.ground) { f.ground = null; f.vy = -f.char.jump; f.jumps = f.char.jumps - 1; }
    else if (f.jumps > 0) { f.jumps--; f.vy = -f.char.jump * 0.94; }
    else return;
    f.fast = false; f.jumpCut = true;
    this.emit('jump', { x: f.x, y: f.y });
  }

  free(f, state = 'free') { f.state = state; f.t = 0; f.move = null; f.ledge = null; }

  physics(f, grav, inp) {
    const c = f.char;
    if (!f.ground) {
      const max = f.fast ? c.fall * 1.5 : c.fall;
      const slam = f.move && f.move.slam;
      if (!slam || f.mf < 9) f.vy = f.vy > max ? Math.max(max, f.vy - 1) : Math.min(max, f.vy + grav + (f.fast ? 1 : 0));
    } else f.vy = 0;
    const k = Math.hypot(f.kx, f.ky);
    if (k > 0) { const s = Math.max(0, k - (f.ground ? 1.2 : 0.42)) / k; f.kx *= s; f.ky *= s; }

    const ox = f.x, oy = f.y, dx = f.vx + f.kx, dy = f.vy + f.ky;
    f.x += dx; f.y += dy;

    // Walls of solid blocks.
    for (const p of this.platforms) {
      if (!p.solid) continue;
      const hw = f.w / 2;
      if (f.y > p.y + 8 && f.y - f.h < p.y + p.h && f.x + hw > p.x && f.x - hw < p.x + p.w) {
        if (ox + hw <= p.x + 1 || (f.x < p.x + p.w / 2 && oy > p.y + 8 && oy - f.h < p.y + p.h)) { f.x = p.x - hw; f.kx = Math.min(0, f.kx) || -f.kx * 0.6; f.vx = Math.min(0, f.vx); }
        else if (oy > p.y + 8 && oy - f.h < p.y + p.h) { f.x = p.x + p.w + hw; f.kx = Math.max(0, f.kx) || -f.kx * 0.6; f.vx = Math.max(0, f.vx); }
        else if (dy < 0) { f.y = p.y + p.h + f.h; f.vy = 0; f.ky = Math.abs(f.ky) * 0.5; }
      }
    }

    // Floors.
    if (f.ground) {
      const p = f.ground;
      if (f.x < p.x - 6 || f.x > p.x + p.w + 6) { f.ground = null; f.jumps = Math.min(f.jumps, c.jumps - 1); }
      else if (f.ky < -1) f.ground = null;
      else { f.y = p.y; f.ky = Math.min(0, f.ky); }
    } else if (dy >= 0) {
      for (const p of this.platforms) {
        if (f.x < p.x - 6 || f.x > p.x + p.w + 6) continue;
        if (!p.solid && (f.dropT > 0 || (inp.y > 0.75 && f.state === 'free' && f.fast))) continue;
        if (oy <= p.y - Math.min(0, p.dy) + Math.max(0, p.dy) + 9 && f.y >= p.y) { this.land(f, p); break; }
      }
    }
    if (!f.ground && f.vy > 0 && f.ledgeCd === 0 && (f.state === 'free' || f.state === 'helpless' || (f.state === 'attack' && f.move.helpless && f.mf > 12))) this.tryLedge(f);
  }

  land(f, p) {
    if (f.state === 'hurt' && f.ky > 9) { // bounce off the floor when launched hard
      f.y = p.y; f.ky *= -0.6; f.vy = 0; this.emit('thud', { x: f.x, y: f.y }); return;
    }
    f.y = p.y; f.ground = p; f.vy = 0; f.ky = Math.min(0, f.ky); f.jumps = f.char.jumps; f.usedUp = false; f.dodged = false; f.fast = false;
    if (f.state === 'attack') {
      const m = f.move;
      if (m.slam && f.mf > 9) {
        this.emit('slam', { x: f.x, y: f.y });
        const lh = m.landHit;
        f.move = { total: 24, hits: [{ ...lh, from: 1, to: 1 + lh.to }] }; f.mf = 0; f.hitIds.clear(); f.vx = 0;
      } else if (['nair', 'fair', 'uair', 'dair'].includes(f.moveKey)) this.free(f);
    }
    this.emit('land', { x: f.x, y: f.y });
  }

  tryLedge(f) {
    for (const p of this.platforms) {
      if (!p.solid) continue;
      for (const side of [-1, 1]) {
        const ex = side < 0 ? p.x : p.x + p.w;
        const near = (f.x - ex) * side;
        if (near > 0 && near < LEDGE_GRAB + f.w / 2 && f.y - f.h < p.y + 34 && f.y > p.y + 20) {
          if (this.fighters.some(o => o !== f && o.state === 'ledge' && o.ledge.x === ex)) continue;
          f.state = 'ledge'; f.t = 0; f.move = null; f.ledge = { x: ex, y: p.y, side }; f.face = -side;
          f.vx = f.vy = f.kx = f.ky = 0; f.jumps = f.char.jumps - 1; f.usedUp = false; f.dodged = false; f.fast = false; f.invuln = Math.max(f.invuln, 30);
          this.emit('grab'); return;
        }
      }
    }
  }

  teleport(f, dx, dy) {
    let x = f.x + dx, y = f.y + dy;
    for (const p of this.platforms) if (p.solid && x + f.w / 2 > p.x && x - f.w / 2 < p.x + p.w && y > p.y && y - f.h < p.y + p.h) y = p.y - 2;
    f.x = x; f.y = y; f.ground = null; f.vy = 0;
  }

  fire(f, s) {
    this.shots.push({ owner: f, x: f.x + s.x * f.face, y: f.y + s.y, vx: s.vx * f.face, vy: s.vy, g: s.g || 0, r: s.r, life: s.life, s, dir: f.face, color: f.color });
    this.emit('shoot');
  }

  pushApart() {
    const fs = this.fighters.filter(f => f.stocks > 0 && f.ground && (f.state === 'free' || f.state === 'shield'));
    for (let i = 0; i < fs.length; i++) for (let j = i + 1; j < fs.length; j++) {
      const a = fs[i], b = fs[j];
      if (a.ground !== b.ground) continue;
      const gap = (a.w + b.w) * 0.36, d = b.x - a.x;
      if (Math.abs(d) < gap) { const s = (d === 0 ? (i % 2 ? 1 : -1) : Math.sign(d)) * 1.3; a.x -= s; b.x += s; }
    }
  }

  overlaps(cx, cy, r, f) {
    const nx = Math.max(f.x - f.w / 2, Math.min(cx, f.x + f.w / 2)), ny = Math.max(f.y - f.h, Math.min(cy, f.y));
    return (cx - nx) ** 2 + (cy - ny) ** 2 <= r * r;
  }
  hittable(f) { return f.stocks > 0 && f.state !== 'dead' && f.invuln <= 0; }

  meleeHits() {
    const landed = [];
    for (const a of this.fighters) {
      if (a.stocks <= 0 || a.state !== 'attack' || a.lag > 0) continue;
      a.move.hits.forEach((h, i) => {
        if (a.mf < h.from || a.mf > h.to) return;
        const cx = a.x + h.x * a.face, cy = a.y + h.y;
        for (const b of this.fighters) {
          const key = b.id + ':' + i;
          if (b === a || a.hitIds.has(key) || !this.hittable(b) || !this.overlaps(cx, cy, h.r, b)) continue;
          a.hitIds.add(key); landed.push([a, b, h, cx, cy]);
        }
      });
    }
    // Collected first so two players hitting each other on the same frame both connect.
    for (const [a, b, h, cx, cy] of landed) {
      const dir = h.x === 0 && h.r > 50 ? Math.sign(b.x - a.x) || a.face : a.face;
      this.applyHit(a, b, h, dir, (cx + b.x) / 2, (cy + b.y - b.h / 2) / 2);
      a.lag = Math.max(a.lag, Math.min(12, 3 + Math.round(h.dmg / 3)));
    }
  }

  stepShots() {
    for (const s of this.shots) {
      s.x += s.vx; s.y += s.vy; s.vy += s.g; s.life--;
      for (const p of this.platforms) {
        if (p.solid && s.x > p.x && s.x < p.x + p.w && s.y + s.r * 0.6 > p.y && s.y < p.y + p.h) s.life = 0;
      }
      if (s.life > 0) for (const b of this.fighters) {
        if (b === s.owner || !this.hittable(b) || !this.overlaps(s.x, s.y, s.r, b)) continue;
        this.applyHit(s.owner, b, s.s, s.dir, s.x, s.y); s.life = 0; break;
      }
      if (s.life <= 0) this.emit('poof', { x: s.x, y: s.y, color: s.color, small: true });
    }
    this.shots = this.shots.filter(s => s.life > 0);
  }

  applyHit(a, b, h, dir, x, y) {
    const lag = Math.min(12, 3 + Math.round(h.dmg / 3));
    if (b.state === 'shield') {
      b.shield -= h.dmg * 1.5; b.vx = dir * h.dmg * 0.5; b.lag = Math.ceil(lag / 2);
      this.emit('block', { x, y });
      if (b.shield <= 0) this.breakShield(b);
      return;
    }
    b.damage = Math.min(999, b.damage + h.dmg); a.dealt += h.dmg;
    b.lastHit = a; b.lastHitAt = this.frame; b.flash = 8;
    const p = b.damage;
    const kb = ((p / 10 + p * h.dmg / 20) * (200 / (b.char.weight + 100)) * 1.4 + 18) * h.growth / 100 + h.base;
    b.lag = lag;
    this.emit('hit', { x, y, power: kb, dmg: h.dmg, id: b.id, by: a.id, color: a.color });
    const m = b.move;
    if (b.state === 'attack' && m.armor && b.mf >= m.armor[0] && b.mf <= m.armor[1]) return;
    let ang = h.angle;
    if (ang < 0 && b.ground) ang = 60; // spikes on the ground pop you up instead
    const sp = kb * 0.235;
    b.kx = Math.cos(rad(ang)) * sp * dir; b.ky = -Math.sin(rad(ang)) * sp;
    b.vx = 0; b.vy = 0; b.fast = false;
    b.stun = Math.round(kb * 0.36); b.state = 'hurt'; b.t = 0; b.move = null; b.ledge = null;
    b.face = -dir; b.usedUp = false; b.buf = {};
    if (b.ky < -1) b.ground = null;
  }

  breakShield(f) { f.state = 'broken'; f.t = 0; f.shield = 0; f.vy = 0; this.emit('break', { x: f.x, y: f.y }); }

  checkBlast(f) {
    const B = this.map.blast;
    const y = f.y - f.h / 2;
    // Going high only counts when you were launched there.
    if (f.x > B.l && f.x < B.r && y < B.b && (y > B.t || f.state !== 'hurt')) return;
    if (this.over) { f.state = 'dead'; f.t = -1e9; return; }
    const by = f.lastHit && f.lastHit !== f && this.frame - f.lastHitAt < 480 ? f.lastHit : null;
    if (by) by.kos++;
    f.falls++; f.stocks--;
    this.emit('ko', { x: Math.max(B.l, Math.min(B.r, f.x)), y: Math.max(B.t, Math.min(B.b, y)), id: f.id, by: by && by.id, color: f.color, left: f.stocks });
    if (f.stocks <= 0) { f.place = this.alive.length + 1; f.state = 'dead'; this.emit('out', { id: f.id, place: f.place }); return; }
    f.state = 'dead'; f.t = 0; f.kx = f.ky = f.vx = f.vy = 0; f.move = null; f.ground = null; f.lag = 0;
  }

  respawn(f) {
    const spot = this.spawnSpot(0.15 + this.rng() * 0.7);
    Object.assign(f, { x: spot.x, y: spot.y - 520, vx: 0, vy: 0, kx: 0, ky: 0, damage: 0, ground: null, jumps: f.char.jumps, shield: 50, invuln: 150, usedUp: false, dodged: false, fast: false, lastHit: null, buf: {}, flash: 0 });
    this.free(f);
    this.emit('spawn', { x: f.x, y: f.y });
  }
}
