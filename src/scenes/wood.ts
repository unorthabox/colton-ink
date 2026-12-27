/** Bark, petals and packets shared by the tree, its roots and the ground. */
import { noise, type Grid } from "./stage";

export interface Point { x: number; y: number }

export const LEAVES = ["#a80f2b", "#cf1f33", "#e8442e", "#ff7a4a", "#fff1e6"];
export const BARK = "#2a0d18";
const BARK_LIGHT = "#7a3a42";
const PETALS = "*o,'";

export const mix = (from: number, to: number, amount: number) => from + (to - from) * amount;

/** Draws a branch through the points, tapering, and returns every step of it. */
export function limb(grid: Grid, points: Point[], start: number, end: number): Point[] {
  const path: Point[] = [];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    const steps = Math.max(1, Math.floor(Math.hypot(b.x - a.x, (b.y - a.y) * 2) * 1.3));
    for (let step = 0; step < steps; step++) {
      path.push({ x: mix(a.x, b.x, step / steps), y: mix(a.y, b.y, step / steps) });
    }
  }
  path.forEach(({ x, y }, i) => {
    const width = mix(start, end, i / path.length);
    for (let across = -width; across <= width; across++) {
      const grain = noise(x + across, y);
      const edge = width > 1 && Math.abs(across) > width - 1;
      grid.wipe(x + across, y);
      grid.put(x + across, y, edge ? (across < 0 ? "(" : ")") : "%#&$"[Math.floor(grain * 4)], grain > 0.75 && across < 0 ? BARK_LIGHT : BARK);
    }
  });
  return path;
}

/** Sends white packets along a path. Speed is in steps per second. */
export function packets(grid: Grid, path: Point[], time: number, count: number, speed: number) {
  for (let i = 0; i < count; i++) {
    const at = path[Math.floor(time * speed + (i * path.length) / count) % path.length];
    if (!at) continue;
    grid.wipe(at.x - 1, at.y, 3);
    grid.text(at.x - 1, at.y, "(@)", "#ffffff");
  }
}

/** Where the root down the side of the page is, so that every canvas agrees. */
export function rootX(grid: Grid, y: number) {
  const narrow = grid.cell.width < 7;
  return narrow ? 3 + Math.sin(y * 0.11) : 7 + Math.sin(y * 0.11) * 2.6;
}

export const rootWidth = (grid: Grid) => (grid.cell.width < 7 ? 1.1 : 2.4);

export function petal(grid: Grid, x: number, y: number, kind: number) {
  grid.put(x, y, PETALS[kind % 4], LEAVES[kind % 5]);
}
