// Shared move set. A character starts from baseMoves() and overrides what makes it special.
//
// hit(from, to, x, y, r, dmg, angle, base, growth)
//   from/to : frames (60 per second) the hit is active
//   x, y    : where the hit circle sits. x = forward from the middle, y = up is negative, 0 is the feet
//   r       : circle size        dmg : percent added
//   angle   : launch direction. 0 = forward, 90 = straight up, -90 = straight down
//   base    : launch power at 0% growth : how much launch power scales with damage
export const hit = (from, to, x, y, r, dmg, angle, base, growth) =>
  ({ from, to, x, y, r, dmg, angle, base, growth });

// Move fields: total (length in frames), hits, plus optional:
//   vel: [{at, x, y}]  set own speed on a frame (x is forward; null leaves it alone)
//   shot: {at, ...}    fire a projectile
//   invuln: [from,to]  cannot be hit      armor: [from,to]  is hit but does not flinch
//   helpless: true     cannot act until landing (used for recovery moves)
//   float: 0..1        gravity multiplier during the move
//   teleport: {at, dist}  blink in the stick direction
//   slam: true         keeps going until it lands, then does landHit
export function baseMoves({ power = 1, reach = 1, speed = 1 } = {}) {
  const F = n => Math.max(1, Math.round(n / speed));
  const h = (a, b, x, y, r, d, ang, base, g) =>
    hit(F(a), Math.max(F(b), F(a) + 1), x * reach, y, r * (0.5 + reach / 2), d * power, ang, base, g);
  return {
    jab:    { total: F(17), hits: [h(3, 6, 52, -44, 28, 4, 35, 18, 45)] },
    side:   { total: F(36), hits: [h(12, 16, 66, -44, 36, 14, 38, 30, 92)], vel: [{ at: F(10), x: 6, y: null }] },
    up:     { total: F(32), hits: [h(8, 14, 12, -108, 42, 11, 86, 32, 88)] },
    down:   { total: F(30), hits: [h(7, 10, 58, -14, 30, 9, 65, 28, 70), h(13, 16, -58, -14, 30, 9, 115, 28, 70)] },
    nair:   { total: F(30), hits: [h(4, 16, 0, -42, 56, 7, 45, 22, 65)] },
    fair:   { total: F(32), hits: [h(8, 13, 60, -46, 36, 11, 42, 26, 86)] },
    uair:   { total: F(28), hits: [h(5, 11, 4, -106, 40, 9, 82, 24, 84)] },
    dair:   { total: F(38), hits: [h(13, 18, 4, 14, 34, 12, -80, 18, 74)] },
    nspecial: { total: F(36), hits: [], shot: { at: F(13), x: 54, y: -46, vx: 13, vy: 0, r: 16, life: 70, dmg: 6 * power, angle: 40, base: 18, growth: 40 } },
    sspecial: { total: F(44), float: 0.25, hits: [h(9, 24, 40, -42, 42, 10, 48, 34, 72)], vel: [{ at: F(8), x: 17, y: -1 }, { at: F(25), x: 5, y: null }] },
    uspecial: { total: F(34), helpless: true, invuln: [2, 6], hits: [h(5, 18, 10, -70, 44, 8, 78, 32, 60)], vel: [{ at: F(5), x: 4, y: -23 }] },
    dspecial: { total: 90, slam: true, hits: [h(8, 88, 0, -6, 42, 10, -70, 20, 60)], vel: [{ at: 1, x: 0, y: -8 }, { at: 9, x: 0, y: 24 }], landHit: hit(0, 5, 0, -14, 96, 11 * power, 70, 34, 72) },
  };
}
