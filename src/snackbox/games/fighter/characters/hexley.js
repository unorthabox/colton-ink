import { baseMoves, hit } from '../moves.js';
export default {
  id: 'hexley', name: 'Hexley', tagline: 'Keeps everyone at a distance',
  w: 56, h: 82,
  run: 7.4, air: 6.2, jump: 18.5, gravity: 0.8, fall: 13, weight: 88, jumps: 2,
  special: 'Fast bolts, lobbed bomb, zap ring',
  art: {
    colors: { f: '#f0b98d', w: '#e8e4f4', o: '#150f1f', y: '#ffd23e', k: '#6b3f22' },
    body: [
      '.......pp.....',
      '......pppp....',
      '.....pppPp....',
      '....ppppPPp...',
      '....pyyyyyp...',
      '..pppppppppp..',
      '....fffffff...',
      '....ffoffof...',
      '....fffffff...',
      '...wwwfffwww..',
      '...wwwwwwwww..',
      '..ppwwwwwwwpp.',
      '.pppPwwwwwPppp',
      '.pp.PPwwwPP.pp',
      '.ff.pPPwPPp.ff',
      '....ppPPPpp...',
      '...ppppPpppp..',
    ],
    legs: [[
      '...pppppppppp.',
      '....kk...kk...',
    ], [
      '..ppppppppppp.',
      '...kk.....kk..',
    ], [
      '....ppppppp...',
      '.....kkkk.....',
    ], [
      '..pppppppppp..',
      '...kk....kk...',
    ]],
  },
  moves: {
    ...baseMoves({ power: 0.92 }),
    nspecial: { total: 26, hits: [], shot: { at: 8, x: 50, y: -46, vx: 20, vy: 0, r: 13, life: 60, dmg: 5, angle: 30, base: 14, growth: 35 } },
    sspecial: { total: 40, hits: [], shot: { at: 14, x: 40, y: -70, vx: 11, vy: -14, g: 0.7, r: 24, life: 120, dmg: 13, angle: 65, base: 34, growth: 72 } },
    dspecial: { total: 42, float: 0.2, invuln: [4, 14], hits: [hit(8, 20, 0, -42, 96, 9, 50, 38, 60)], vel: [{ at: 1, x: 0, y: 0 }] },
  },
};
