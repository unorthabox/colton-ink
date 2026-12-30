import { baseMoves, hit } from '../moves.js';
export default {
  id: 'boo', name: 'Boo', tagline: 'Now you see them',
  w: 60, h: 82,
  run: 7, air: 7.2, jump: 17, gravity: 0.65, fall: 10, weight: 80, jumps: 3,
  special: 'Up special teleports where you aim',
  art: {
    colors: { w: '#eef0ff', g: '#a9abd6', o: '#150f1f' },
    body: [
      '....wwwwww....',
      '..wwwwwwwwww..',
      '.wwwwwwwwwwww.',
      '.wwwwoowwoow..',
      '.wwwwoowwooww.',
      'wwwwwoowwoowww',
      'wwwwwwwwwwwwww',
      'wwppwwooowwppw',
      'wwwwwwooowwwww',
      '.wwwwwwwwwwww.',
      '.pppppppppppp.',
      '.wwwwwwwwwwww.',
      '.gwwwwwwwwwwg.',
      '.gwwwwwwwwwwg.',
    ],
    legs: [[
      '.ggwwgwwgwwgg.',
      '.g.gg.gg.gg.g.',
    ], [
      '..gwwgwwggwwg.',
      '...gg..gg..gg.',
    ], [
      'ggwwggwwgwwg..',
      'g.gg..gg.gg...',
    ], [
      '.ggwwgwwgwwgg.',
      '..gg..gg..gg..',
    ]],
  },
  moves: {
    ...baseMoves(),
    nspecial: { total: 40, hits: [], shot: { at: 14, x: 50, y: -46, vx: 6, vy: 0, r: 26, life: 130, dmg: 8, angle: 55, base: 24, growth: 50 } },
    uspecial: { total: 40, helpless: true, invuln: [4, 20], float: 0, vel: [{ at: 1, x: 0, y: 0 }], teleport: { at: 14, dist: 340 }, hits: [hit(15, 20, 0, -42, 62, 8, 80, 32, 60)] },
  },
};
