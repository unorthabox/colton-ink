import { baseMoves, hit } from '../moves.js';
export default {
  id: 'boulder', name: 'Boulder', tagline: 'Slow. Heavy. Hits like a wall',
  w: 88, h: 102,
  run: 5.8, air: 5, jump: 18, gravity: 0.95, fall: 16, weight: 135, jumps: 2,
  special: 'Charges shrug off hits',
  art: {
    colors: { s: '#5e566f', S: '#978ea8', o: '#150f1f', e: '#ff8a2a', y: '#ffb04a' },
    body: [
      '.....ssssssss.....',
      '....sSSSSSSSSs....',
      '....sSSSSSSSSs....',
      '....sSoeeSoees....',
      '....sSoeeSoees....',
      '....sSSSSSSSSs....',
      '.sssssSoooooSssss.',
      'sSSSsspppppppsSSSs',
      'sSSSSpPPPPPPPpSSSs',
      'sSSsspPPyyPPPpssSs',
      'sSs.sSSyyyySSs.sSs',
      'sSs.sSSSyySSSs.sSs',
      'SSS.sSSSSSSSSs.SSS',
      'SSS.ssSSSSSSss.SSS',
      '.....ssssssss.....',
    ],
    legs: [[
      '....sSSs..sSSs....',
      '....sSSs..sSSs....',
      '....ssss..ssss....',
      '...sSSSs..sSSSs...',
    ], [
      '...sSSs....sSSs...',
      '..sSSs......sSSs..',
      '..ssss......ssss..',
      '..sSSSs.....sSSSs.',
    ], [
      '......sSSSs.......',
      '......sSSSs.......',
      '......sssss.......',
      '......sSSSSs......',
    ], [
      '...sSSSs..sSSSs...',
      '...sSSs....sSSs...',
      '...ssss....ssss...',
      '....ss......ss....',
    ]],
  },
  moves: {
    ...baseMoves({ power: 1.3, reach: 1.2, speed: 0.85 }),
    nspecial: { total: 58, armor: [6, 30], hits: [hit(26, 32, 72, -50, 52, 21, 40, 40, 90)] },
    sspecial: { total: 54, armor: [4, 30], float: 0.5, hits: [hit(12, 30, 50, -50, 54, 14, 45, 40, 78)], vel: [{ at: 11, x: 14, y: -4 }, { at: 31, x: 3, y: null }] },
  },
};
