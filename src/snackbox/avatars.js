// The snacks that stand in for players on the shared screens. One letter per
// pixel; p is the player's colour. Games bring their own characters.
const C = { o: '#150f1f', w: '#fff6d0', y: '#ffd23e', b: '#a8622c', B: '#d99a4e', r: '#d9503f', g: '#5fae4a', k: '#ff9fc0', n: '#f0c074' };
const ART = [
`...ww.www...
..wwwwwwww..
.wwywwwwyww.
.wwwwwwwwww.
.pwppwwppwp.
.pwppwwppwp.
.pwowwwwowp.
.pwowwwwowp.
..wpwoowpw..
..wpwwwwpw..
..wpwwwwpw..
..wwpwwpww..`,
`......yy....
.....yy.....
.....y......
.wwwwwwwwww.
.pppppppppp.
.pppppppppp.
.wwowwwwoww.
.wwowwwwoww.
..wwwoowww..
..pppppppp..
..pppppppp..
...pppppp...`,
`...pppppp...
..pppppppp..
.ppwpppppyp.
pppppppppppp
ppoppppppopp
ppopp..ppopp
pppp....pppp
nppp....pppn
nnpppppppnnn
.nnnppnnnnn.
..nnnnnnnn..
...nnnnnn...`,
`BBBBBBBBBBBB
BnnnnnnnnnnB
.yyyyyyyyyy.
.yrryyyyrry.
.yyoyyyyoyy.
..yoyyyyoy..
..yyyooyyy..
...yyrryy...
...yyrryy...
....yyyy....
....yyyy....
.....yy.....`,
`..BBBBBBBB..
.BBnBBBnBBB.
BBBBBnBBBBBB
BBoBBBBBBoBB
BBoBBooBBoBB
gggggggggggg
pppppppppppp
bbbbbbbbbbbb
.yybbyybbyy.
BBBBBBBBBBBB
.BBBBBBBBBB.
............`,
`....pppp....
..pppppppp..
.pppwpppppp.
.pppppppppp.
.ppoppppopp.
.ppoppppopp.
.ppppoopppp.
..BBBBBBBB..
..BnBnBnBB..
...BnBnBB...
....BnBB....
.....BB.....`,
`...BBBBBB...
..BBBBbbBB..
.BbbBBbbBBB.
BBbbBBBBBBBB
BBBoBBBBoBBB
BBBoBBBBoBBB
BBBBBooBBBbB
BbbBBBBBBBBB
BbbBBBbbBBBB
.BBBBBbbBBB.
..BBBBBBBB..
...BBBBBB...`,
`....gg.gg...
...grrgggr..
..yyyyyyyyg.
.yyyyyyyyyyg
.yyyyyyyyyyr
yyyoyyyyoyyy
yyyoyyyyoyyy
yyyyyooyyyyy
yyyyyyyyyyyy
yyyyyyyyyyyy
.yyyyyyyyyy.
............`,
].map((s) => s.split('\n'));

const bank = new Map();
function sprite(slot, color) {
  const key = slot + color;
  if (bank.has(key)) return bank.get(key);
  const rows = ART[slot % ART.length], cv = document.createElement('canvas'), c = cv.getContext('2d');
  cv.width = 14; cv.height = 14;
  const put = (dx, dy, all) => rows.forEach((r, j) => [...r].forEach((q, i) => { if (q !== '.') { c.fillStyle = all || (q === 'p' ? color : C[q]); c.fillRect(i + 1 + dx, j + 1 + dy, 1, 1); } }));
  for (const [x, y] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) put(x, y, color);
  put(0, 0);
  bank.set(key, cv);
  return cv;
}

export function avatar(cv, { slot, color }, t = 0, cheer = false) {
  const c = cv.getContext('2d'), s = Math.min(cv.width / 16, cv.height / 18), hop = cheer ? Math.abs(Math.sin(t * 6)) * 2 : 0, b = cheer ? 0 : Math.sin(t * 4 + slot) * 0.02;
  c.clearRect(0, 0, cv.width, cv.height); c.save(); c.imageSmoothingEnabled = false;
  c.translate(cv.width / 2, cv.height - s - hop * s); c.scale((1 - b) * s, (1 + b) * s);
  c.drawImage(sprite(slot, color), -7, -14); c.restore();
}
