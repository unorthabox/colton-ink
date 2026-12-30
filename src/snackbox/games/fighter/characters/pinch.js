import { baseMoves, hit } from '../moves.js';
export default {
  id: 'pinch', name: 'Pinch', tagline: 'Low, wide and in a mood',
  w: 92, h: 60,
  run: 8.4, air: 5.4, jump: 18.5, gravity: 0.95, fall: 15, weight: 116, jumps: 2,
  special: 'Double pinch, scuttle, geyser, shell guard',
  art: {
    colors: { r: '#d9503f', w: '#ffffff', o: '#150f1f' },
    body: [
      '..r.r..........r.r..',
      '.rr.rr........rr.rr.',
      '.rrrrr..w..w..rrrrr.',
      '..rrr...o..o...rrr..',
      '...r....r..r....r...',
      '...rrpppppppppprr...',
      '....pPPPPPPPPPPp....',
      '...pPPwPPPPPPwPPp...',
      '..rrPPPPooooPPPPrr..',
      '..rrrrrrrrrrrrrrrr..',
    ],
    legs: [[
      '.r..rr.r....r.rr..r.',
      '.r..r..r....r..r..r.',
    ], [
      'r..rr..r....r..rr..r',
      'r..r...r.....r..r...',
    ], [
      '..r..rr.r..r.rr..r..',
      '...r.r..r..r..r.r...',
    ], [
      '.rr.rr.r....r.rr.rr.',
      'r...r.r......r.r...r',
    ]],
  },
  moves: {
    ...baseMoves({ power: 1.08, reach: 1.1 }),
    nspecial: { total: 40, hits: [hit(12, 14, 70, -30, 40, 5, 80, 10, 10), hit(20, 24, 70, -30, 44, 12, 50, 34, 84)] },
    dspecial: { total: 48, invuln: [3, 26], hits: [hit(26, 31, 0, -30, 88, 11, 60, 36, 74)], vel: [{ at: 1, x: 0, y: null }] },
  },
};
