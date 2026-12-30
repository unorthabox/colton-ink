import { BTN } from './config.js';
// A simple computer player: chase someone, hit them, try to get back when knocked off.
export class Bot {
  constructor() { this.think = 0; this.x = 0; this.y = 0; this.held = 0; this.prev = 0; }
  input(match, f) {
    if (--this.think <= 0) { this.decide(match, f); this.think = 5 + Math.floor(match.rng() * 9); }
    else this.held &= BTN.SHIELD | BTN.JUMP;
    const pressed = this.held & ~this.prev; this.prev = this.held;
    return { x: this.x, y: this.y, held: this.held, pressed };
  }
  decide(match, f) {
    const r = match.rng;
    this.x = 0; this.y = 0; this.held = 0;
    const floors = match.platforms.filter(p => p.solid);
    const over = floors.some(p => f.x > p.x - 10 && f.x < p.x + p.w + 10 && f.y <= p.y + 20);
    if (!f.ground && !over) { // off the stage: get back
      const home = floors.map(p => Math.max(p.x + 60, Math.min(p.x + p.w - 60, f.x))).sort((a, b) => Math.abs(a - f.x) - Math.abs(b - f.x))[0];
      this.x = Math.sign(home - f.x);
      if (f.state === 'ledge') { this.held = BTN.JUMP; return; }
      if (f.vy > 2 && f.jumps > 0 && f.y > -260) this.held = this.prev & BTN.JUMP ? 0 : BTN.JUMP;
      else if (f.vy > 2 && !f.usedUp && f.y > -60) { this.held = BTN.SPECIAL; this.x *= 0.4; this.y = -1; }
      return;
    }
    const foes = match.fighters.filter(o => o !== f && o.stocks > 0 && o.state !== 'dead');
    if (!foes.length) return;
    const t = foes.sort((a, b) => Math.hypot(a.x - f.x, a.y - f.y) - Math.hypot(b.x - f.x, b.y - f.y))[r() < 0.85 ? 0 : Math.floor(r() * foes.length)];
    const dx = t.x - f.x, dy = t.y - f.y, dir = Math.sign(dx) || 1;
    if (r() < 0.12) return; // hesitate, so it can be beaten
    if (t.state === 'attack' && Math.abs(dx) < 130 && f.ground && r() < 0.3) { this.held = BTN.SHIELD; this.think = 18; return; }
    if (Math.abs(dx) < 105 && Math.abs(dy) < 110) {
      const q = r();
      if (dy < -50) this.y = -1; else if (q < 0.55) this.x = dir; else if (q < 0.7) this.y = 1; else this.x = dir * 0.3;
      this.held = r() < 0.8 ? BTN.ATTACK : BTN.SPECIAL;
      if (this.held === BTN.SPECIAL && this.y > 0 && !over) this.y = 0;
      return;
    }
    // Don't walk off the edge chasing somebody.
    const ahead = f.x + dir * 90, safe = match.platforms.some(p => ahead > p.x && ahead < p.x + p.w && p.y >= f.y - 40);
    this.x = safe || !f.ground ? dir : 0;
    if (!safe && f.ground && Math.abs(dx) > 200) { this.held = BTN.JUMP; this.x = dir; }
    if (dy < -120 && r() < 0.6) this.held = BTN.JUMP;
    else if (dy > 100 && f.ground && !f.ground.solid) { this.y = 1; this.x = 0; }
    else if (Math.abs(dx) > 260 && Math.abs(dy) < 60 && r() < 0.25) { this.held = BTN.SPECIAL; this.x = r() < 0.6 ? dir * 0.3 : dir; }
  }
}
