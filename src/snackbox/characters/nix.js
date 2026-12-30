import { baseMoves, hit } from '../moves.js';
export default {
  id: 'nix', name: 'Nix', tagline: 'Fast, light, never sits still',
  w: 54, h: 78,
  run: 11, air: 8, jump: 18.5, gravity: 0.95, fall: 16, weight: 78, jumps: 2,
  special: 'Quick dart, long blitz, rocket hop, dive',
  art: {
    colors: { g: '#4f8a3a', G: '#8cc750', o: '#150f1f', e: '#ffd23e', w: '#fff6d0', k: '#6b3f22', y: '#ffd23e' },
    body: [
      'g..........g',
      'gg.gggggg.gg',
      '.ggGGGGGGgg.',
      '..gGooGoog..',
      '..gGeoGeog..',
      '..ggGGGGGg..',
      '...gowowg...',
      '...pppppp...',
      '..gppPPppg..',
      '..g.pPPp.g..',
      '...kkykkk...',
      '...kk..kk...',
    ],
    legs: [[
      '...gg..gg...',
      '...kkk.kkk..',
    ], [
      '..gg....gg..',
      '..kkk....kkk',
    ], [
      '....ggg.....',
      '....kkkk....',
    ], [
      '..ggg..ggg..',
      '..kk....kkk.',
    ]],
  },
  moves: {
    ...baseMoves({ power: 0.85, speed: 1.3 }),
    sspecial: { total: 38, float: 0.1, hits: [hit(6, 20, 34, -40, 38, 7, 60, 34, 60)], vel: [{ at: 5, x: 25, y: 0 }, { at: 21, x: 6, y: null }] },
  },
};
