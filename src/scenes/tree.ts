/** The home page scene: a bonsai that is also a spanning tree of the site. */
import { BARK, LEAVES, limb, mix, packets, petal, rootWidth, rootX, type Point } from "./wood";
import { noise, play, type Grid } from "./stage";

/** Centre and size of a clump of leaves, as shares of the drawing. */
type Clump = [x: number, y: number, width: number, height: number];

/** Trunk from the pot upward. */
const TRUNK = [[0.5, 0.86], [0.47, 0.74], [0.53, 0.62], [0.575, 0.5], [0.53, 0.38], [0.5, 0.27]];
/** Which point of the trunk each branch leaves from, in the order of `branches` in site.ts. */
const FORKS = [1, 2, 4, 4, 5, 1, 1];
const WIDE: Clump[] = [
  [0.29, 0.56, 0.15, 0.08],
  [0.76, 0.5, 0.16, 0.085],
  [0.33, 0.33, 0.13, 0.075],
  [0.68, 0.28, 0.14, 0.075],
  [0.5, 0.17, 0.14, 0.085],
  [0.79, 0.69, 0.09, 0.05],
  [0.19, 0.725, 0.08, 0.045],
];
const TALL: Clump[] = [
  [0.27, 0.55, 0.27, 0.06],
  [0.73, 0.48, 0.27, 0.06],
  [0.27, 0.375, 0.25, 0.055],
  [0.73, 0.32, 0.27, 0.055],
  [0.47, 0.215, 0.29, 0.06],
  [0.8, 0.655, 0.18, 0.04],
  [0.2, 0.69, 0.18, 0.04],
];
/** How far the pointer's breeze reaches, in cells. */
const REACH = 11;
const MAX_PETALS = 140;

export function tree(canvas: HTMLCanvasElement) {
  const links = [...canvas.parentElement!.querySelectorAll<HTMLAnchorElement>("[data-branch]")];
  let lit = -1;
  links.forEach((link, i) => {
    for (const type of ["pointerenter", "focus"]) link.addEventListener(type, () => { lit = i; });
    for (const type of ["pointerleave", "blur"]) link.addEventListener(type, () => { lit = -1; });
  });

  const petals: (Point & { dx: number; dy: number; kind: number })[] = [];
  const shed = (x: number, y: number, push = 0) => {
    if (petals.length >= MAX_PETALS) petals.shift();
    const angle = Math.random() * Math.PI * 2;
    petals.push({ x, y, dx: Math.cos(angle) * push * 2, dy: Math.sin(angle) * push, kind: Math.floor(Math.random() * 20) });
  };
  let before = 0;
  let heard = -1;
  let placed = "";

  return play(canvas, (grid, time, pointer) => {
    const { cols, rows, cell } = grid;
    const tall = cols < rows * 1.3;
    const clumps = tall ? TALL : WIDE;
    const span = tall ? cols : Math.min(cols, rows * 2.9);
    const left = (cols - span) / 2;
    const at = ([x, y]: number[]): Point => ({ x: left + x * span, y: y * rows + rows * 0.03 });

    sky(grid, time, at([0.6, 0.36]));

    // Real links sit on the leaves, so move them whenever the size changes.
    const size = `${cols} ${rows} ${cell.width}`;
    if (size !== placed) {
      placed = size;
      clumps.forEach((clump, i) => {
        const { x, y } = at(clump);
        links[i].style.left = `${x * cell.width}px`;
        links[i].style.top = `${y * cell.height}px`;
      });
    }

    // Pot, then the root that leaves it and runs down the side of the page.
    const pot = Math.floor(at([0, 0.86]).y);
    const middle = Math.floor(at([0.5, 0]).x);
    const half = Math.floor(span * (tall ? 0.2 : 0.13));
    const floor = rows - 1;
    const root = limb(grid, [
      { x: middle - half + 5, y: pot + 4 },
      { x: middle - half - 2, y: mix(pot + 4, floor, 0.55) },
      { x: rootX(grid, 0) + (tall ? 6 : 16), y: mix(pot + 4, floor, 0.75) },
      { x: rootX(grid, 0), y: floor },
      { x: rootX(grid, 0), y: floor + 1 },
    ], 1, rootWidth(grid));
    limb(grid, [
      { x: middle + half - 5, y: pot + 4 },
      { x: middle + half + 3, y: mix(pot + 4, floor, 0.5) },
      { x: middle + half * 2.4, y: mix(pot + 4, floor, 0.7) },
    ], 1, 0.4);

    const trunk = TRUNK.map((point) => {
      const { x, y } = at(point);
      return { x: x + Math.sin(time * 0.5 + point[1] * 3) * (1 - point[1]) * 0.8, y };
    });
    const sway = (i: number) => Math.sin(time * 0.6 + i) * (1 - clumps[i][1]) * 1.8;
    const branches = clumps.map((clump, i) => {
      const from = trunk[FORKS[i]];
      const { x, y } = at(clump);
      const to = { x: x + sway(i), y: y + 1 };
      return limb(grid, [from, { x: mix(from.x, to.x, 0.5), y: mix(from.y, to.y, 0.35) + 1 }, to], tall ? 1.2 : 2.2, 0.6);
    });
    const stem = limb(grid, trunk, span * (tall ? 0.045 : 0.03), span * (tall ? 0.018 : 0.011));

    // Traffic climbs from the root bridge to every branch.
    branches.forEach((branch, i) => {
      const fork = Math.floor((stem.length * FORKS[i]) / 5);
      packets(grid, [...stem.slice(0, fork), ...branch], time, i === lit ? 9 : 3, i === lit ? 45 : 20 + i * 3);
    });
    packets(grid, root, time, 2, 26);

    const breeze = pointer.at;
    clumps.forEach((clump, i) => {
      const centre = at(clump);
      const cx = centre.x + sway(i);
      const width = clump[2] * span;
      const height = clump[3] * rows * 1.15;
      for (let y = -height; y <= height * 0.7; y++) {
        for (let x = -width; x <= width; x++) {
          const n = noise(Math.floor(x) + i * 99, Math.floor(y) + i * 7);
          const edge = (x / width) ** 2 + (y / height) ** 2 + (n - 0.5) * 0.35 - Math.sin(x * 0.35 + i) * 0.08;
          if (edge > 1) continue;
          let light = (-y / height) * 0.45 + 0.45 + (n - 0.5) * 0.7 + Math.sin(x * 0.12 + time * 1.3 + i) * 0.12;
          if (i === lit) light += 0.3;
          let blown = 0;
          if (breeze) {
            const near = 1 - Math.hypot(cx + x - breeze.x, (centre.y + y - breeze.y) * 1.78) / REACH;
            if (near > 0) {
              light += near * 0.5;
              blown = Math.sin(time * 9 + n * 6) * near * 3;
              if (Math.random() < 0.0035) shed(cx + x, centre.y + y, 4);
            }
          }
          const shade = LEAVES[Math.max(0, Math.min(4, Math.floor(light * 4.6)))];
          const leaf = "&@%*o"[Math.floor(n * 5 + ((time * 0.7 + n * 9) % 1) * 0.4)] ?? "&";
          grid.wipe(cx + x + blown, centre.y + y);
          grid.put(cx + x + blown, centre.y + y, leaf, shade);
        }
      }
      if (i === lit && Math.random() < 0.5) shed(cx + (Math.random() * 2 - 1) * width, centre.y, 3);
    });

    drawPot(grid, middle, pot, half);

    // Petals: a few always falling, more when the leaves are touched.
    if (!petals.length) {
      for (let i = 0; i < 34; i++) shed(noise(i, 3) * cols, noise(i, 2) * rows);
    }
    const press = pointer.presses.at(-1);
    if (press && press.time !== heard) {
      heard = press.time;
      for (let i = 0; i < 30; i++) shed(press.x, press.y, 5 + Math.random() * 14);
    }
    const step = time - before;
    before = time;
    if (Math.random() < step * 7) shed(Math.random() * cols * 0.9, rows * 0.1);
    for (let i = petals.length - 1; i >= 0; i--) {
      const p = petals[i];
      p.dx *= 1 - step * 1.6;
      p.dy *= 1 - step * 1.6;
      p.x += (p.dx + 2 + Math.sin(time * 1.1 + p.kind) * 4) * step;
      p.y += (p.dy + 2.4 + (p.kind % 5) * 0.5) * step;
      if (p.y > rows || p.x > cols) petals.splice(i, 1);
      else petal(grid, p.x, p.y, p.kind);
    }
  });
}

function sky(grid: Grid, time: number, sun: Point) {
  const squash = grid.cell.width / grid.cell.height;
  const radius = Math.min(grid.rows * 0.3, grid.cols * squash * 0.42);
  for (let y = 0; y < grid.rows; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const distance = Math.hypot((x - sun.x) * squash, y - sun.y);
      if (distance < radius) {
        if ((x + y * 2) % 3) grid.put(x, y, distance < radius * 0.95 ? ":" : "o", "#fbd9cf");
      } else if (Math.sin(x * 0.045 + y * 0.5 + time * 0.25) + Math.sin(y * 0.31 - time * 0.13) > 1.45) {
        grid.put(x, y, "-", "#e99a98");
      }
    }
  }
}

function drawPot(grid: Grid, middle: number, top: number, half: number) {
  const glaze = "#1f4a5c";
  const inner = half * 2;
  const shape = [
    `.${"_".repeat(inner)}.`,
    `|${" ".repeat(inner)}|`,
    ` \\${"_".repeat(inner - 2)}/ `,
    `   ||${" ".repeat(Math.max(0, inner - 8))}||`,
  ];
  shape.forEach((row, i) => {
    if (i < 3) grid.wipe(middle - half - 1, top + i + 1, inner + 2);
    grid.text(middle - half - 1, top + i + 1, row, glaze);
  });
  const name = "root bridge";
  grid.text(middle - Math.floor(name.length / 2), top + 2, name, BARK);
}
