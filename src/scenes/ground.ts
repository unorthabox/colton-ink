/** The footer scene: where the petals land. */
import { LEAVES, petal, rootX } from "./wood";
import { noise, play } from "./stage";

/** How far the pointer kicks petals up, in cells. */
const REACH = 14;

export function ground(canvas: HTMLCanvasElement) {
  return play(canvas, (grid, time, { at }) => {
    const { cols, rows } = grid;
    for (let x = 0; x < cols; x++) {
      const drift = 0.5 + Math.sin(x * 0.045) * 0.22 + Math.sin(x * 0.013 + 2) * 0.22;
      const heap = rows * (0.28 + drift * 0.4) + Math.max(0, 5 - Math.abs(x - rootX(grid, 0)) * 0.6);
      for (let deep = 0; deep < heap; deep++) {
        const n = noise(x, deep + 40);
        // Thin at the top of the heap, solid at the bottom.
        if (n > 0.3 + (1 - deep / heap) * 0.75) continue;
        let y = rows - 1 - deep;
        if (at) {
          const near = 1 - Math.hypot(x - at.x, (y - at.y) * 1.78) / REACH;
          if (near > 0) y -= near * (4 + n * 14) * (0.7 + Math.sin(time * 5 + n * 20) * 0.3);
        }
        const light = 0.15 + (deep / heap) * 0.6 + noise(x + 9, deep) * 0.35;
        grid.put(x, y, "&@%*o"[Math.floor(noise(deep, x) * 5)], LEAVES[Math.min(4, Math.floor(light * 4.6))]);
      }
    }
    for (let i = 0; i < 18; i++) {
      const y = (noise(i, 2) * rows + time * (2 + noise(i) * 2)) % rows;
      petal(grid, (noise(i, 3) * cols + Math.sin(time * 0.9 + i * 2) * 5 + y * 0.3) % cols, y, i);
    }
  });
}
