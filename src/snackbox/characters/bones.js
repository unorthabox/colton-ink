// The all-rounder, and the one to copy when you make your own. How to: src/snackbox/README.md
import { baseMoves } from '../moves.js';
export default {
  id: 'bones', name: 'Bones', tagline: 'Good at everything, great at nothing',
  w: 62, h: 84,
  run: 8, air: 6.4, jump: 18.5, gravity: 0.85, fall: 14, weight: 100, jumps: 2,
  special: 'Skull toss, dash, uppercut, ground slam',
  art: {
    colors: { w: '#efe6cc', g: '#b9ab8c', o: '#150f1f' },
    body: [
      '...wwwwww...',
      '..wwwwwwww..',
      '..wwwoowoo..',
      '..wwwoowoo..',
      '..wwwwwoww..',
      '...wwowowo..',
      '.....gg.....',
      '..pppppppp..',
      '..w.pppp.w..',
      '..w.wggw.w..',
      '..g.gwwg.g..',
      '.....gg.....',
      '...wwwwww...',
    ],
    legs: [[
      '...ww..ww...',
      '...w....w...',
      '..www..www..',
    ], [
      '..ww....ww..',
      '..w......w..',
      '..www....www',
    ], [
      '....www.....',
      '....ww......',
      '....wwww....',
    ], [
      '..www..www..',
      '..ww....www.',
      '..w.........',
    ]],
  },
  moves: { ...baseMoves() },
};
