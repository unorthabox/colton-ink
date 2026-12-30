// A map: solids (floor blocks you can't pass through), platforms (jump up through, hold down to drop),
// blast (cross this line and you lose a life) and a theme (backdrop, see draw.js). 0,0 is the middle of the main floor.
// A platform with `move` slides back and forth: {dx, dy, period in frames}.
export const MAPS = [
  {
    id: 'hall', name: 'Great Hall', blurb: 'Room for everybody', theme: 'hall',
    solids: [{ x: -760, y: 0, w: 1520, h: 150 }],
    platforms: [{ x: -620, y: -190, w: 320 }, { x: 300, y: -190, w: 320 }, { x: -180, y: -360, w: 360 }],
    blast: { l: -1550, r: 1550, t: -1350, b: 850 },
  },
  {
    id: 'bridge', name: 'Broken Bridge', blurb: 'Mind the gap', theme: 'night',
    solids: [{ x: -900, y: 0, w: 760, h: 420 }, { x: 140, y: 0, w: 760, h: 420 }],
    platforms: [{ x: -130, y: -40, w: 260, move: { dx: 0, dy: 150, period: 420 } }, { x: -700, y: -210, w: 280 }, { x: 420, y: -210, w: 280 }],
    blast: { l: -1650, r: 1650, t: -1350, b: 850 },
  },
  {
    id: 'forge', name: 'The Forge', blurb: 'The platforms move. The lava does not care', theme: 'forge',
    solids: [{ x: -540, y: 0, w: 1080, h: 170 }],
    platforms: [{ x: -960, y: -90, w: 260, move: { dx: 130, dy: 0, period: 500 } }, { x: 700, y: -90, w: 260, move: { dx: -130, dy: 0, period: 500 } }, { x: -150, y: -230, w: 300, move: { dx: 260, dy: 0, period: 640 } }],
    blast: { l: -1550, r: 1550, t: -1350, b: 850 },
  },
];
export const mapById = id => MAPS.find(m => m.id === id) || MAPS[0];
