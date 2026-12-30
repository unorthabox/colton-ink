import { baseMoves } from '../moves.js';
export default {
  id: 'gloop', name: 'Gloop', tagline: 'Five jumps and zero fear',
  w: 68, h: 70,
  run: 7.2, air: 6.6, jump: 16, gravity: 0.6, fall: 10, weight: 76, jumps: 5,
  special: 'Goo shot, roll, big bounce, body drop',
  art: {
    colors: { w: '#ffffff', o: '#150f1f', e: '#ffffff' },
    body: [
      '.....pppppp.....',
      '...pppPPPPppp...',
      '..ppPwwPPPPPpp..',
      '.ppPwwPPPPPPPpp.',
      '.pPPwPPooPPooPp.',
      'ppPPPPPoePPoePpp',
      'pPPPPPPooPPooPPp',
      'pPPPPPPPPPPPPPPp',
      'pPPPPPPPoooooPPp',
      'pPPPPPPPPoooPPPp',
      'ppPPPPPPPPPPPPpp',
      '.pppPPPPPPPPppp.',
      '..pppppppppppp..',
    ],
  },
  moves: { ...baseMoves({ power: 0.95, reach: 0.9, speed: 1.1 }) },
};
