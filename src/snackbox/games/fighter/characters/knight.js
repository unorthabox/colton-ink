import { baseMoves, hit } from '../moves.js';
export default {
  id: 'knight', name: 'Sir Stabs', tagline: 'Long sword, short temper',
  w: 56, h: 88, weapon: 'sword',
  run: 7.8, air: 6.4, jump: 18.5, gravity: 0.85, fall: 14, weight: 94, jumps: 2,
  special: 'Sword wave, lunge, rising slash, spin',
  art: {
    colors: { h: '#b09a72', H: '#f3e6c4', s: '#5d6883', S: '#aebace', o: '#150f1f', e: '#8fe8ff', y: '#ffd23e', k: '#6b3f22' },
    body: [
      'h............h',
      'hH..........Hh',
      'hHh.ssssss.hHh',
      '.hHssSyySSsHh.',
      '..hsSSyySSSh..',
      '...sSSyySSSs..',
      '...sSoooooooo.',
      '...sSoeeooeeo.',
      '...sSSoooooSs.',
      '...ssSSoSoSo..',
      '..ppsSSSSSss..',
      '.SSpppyypppSS.',
      '.SSppyyyyppSS.',
      '...kkkyykkk...',
      '...pppppppp...',
    ],
    legs: [[
      '...sss..sss...',
      '...ooo..oooo..',
    ], [
      '..sss....sss..',
      '..ooo....oooo.',
    ], [
      '.....ssss.....',
      '.....ooooo....',
    ], [
      '..sss..ssss...',
      '..ooo....ooo..',
    ]],
  },
  moves: {
    ...baseMoves({ reach: 1.5, speed: 0.94 }),
    dspecial: { total: 46, float: 0.4, hits: [hit(8, 12, 60, -42, 58, 7, 60, 26, 50), hit(20, 25, 0, -42, 100, 9, 45, 34, 76)] },
  },
};
