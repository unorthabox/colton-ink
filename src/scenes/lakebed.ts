/** The footer scene: the bottom of the lake, with a server rack still running. */
import { noise, pick, play } from "./stage";

const RACK_W = 25;
const UNITS = 6;
const WEED = ["#1d5a3c", "#2f7a45", "#4f9a4a"];
const MUD = ["#3b3a35", "#54493a", "#6b5a42"];
const STEEL = "#8fb0b8";

export function lakebed(canvas: HTMLCanvasElement, background: string) {
  return play(canvas, background, (grid, time) => {
    const { cols, rows } = grid;
    const ground = (x: number) => Math.floor(rows - 4 - Math.sin(x * 0.045) * 1.4 - Math.sin(x * 0.11 + 2) * 0.8);
    const rackX = Math.floor(cols * (cols < 110 ? 0.5 : 0.68));

    // Weeds, swaying together with the current.
    for (let i = 0; i < cols / 3; i++) {
      const root = Math.floor(i * 3 + noise(i, 9) * 3);
      if (root > rackX - 3 && root < rackX + RACK_W + 2) continue;
      const height = 2 + noise(i, 4) ** 2 * rows * 0.62;
      for (let k = 0; k < height; k++) {
        const bend = Math.sin(time * 0.9 + root * 0.06 + k * 0.22) * k * 0.2;
        grid.put(root + bend, ground(root) - k, bend > k * 0.07 ? ")" : bend < -k * 0.07 ? "(" : "|", pick(WEED, k / height));
      }
    }

    // The rack, sunk a little into the mud.
    const top = ground(rackX + RACK_W / 2) - UNITS * 2;
    grid.wipe(rackX, top, RACK_W, UNITS * 2 + 2);
    grid.text(rackX, top, `.${"_".repeat(RACK_W - 2)}.`, STEEL);
    for (let u = 0; u < UNITS; u++) {
      const y = top + 1 + u * 2;
      grid.text(rackX, y, `| [${"=".repeat(9)}]`, STEEL);
      grid.text(rackX, y + 1, `|${"_".repeat(RACK_W - 2)}|`, STEEL);
      grid.put(rackX + RACK_W - 1, y, "|", STEEL);
      for (let led = 0; led < 5; led++) {
        const lit = noise(u * 7 + led, time * (2 + noise(u, led) * 3)) > 0.4;
        grid.put(rackX + 15 + led * 1.6, y, lit ? "o" : ".", lit ? (led === 4 ? "#ffb84a" : "#7ef0a0") : "#2d5a55");
      }
    }

    // Air escaping from it.
    for (let i = 0; i < 9; i++) {
      const rise = (time * (1.6 + noise(i) * 1.6) + noise(i, 2) * rows) % rows;
      const y = top - rise;
      grid.put(rackX + 4 + noise(i, 5) * 16 + Math.sin(time * 1.4 + i) * 1.3, y, rise > rows * 0.4 ? "O" : rise > 4 ? "o" : ".", "#7cc3cf");
    }

    for (let x = 0; x < cols; x++) {
      for (let y = ground(x); y < rows; y++) {
        grid.wipe(x, y);
        grid.put(x, y, y === ground(x) ? pick("_.-~", noise(x, 1)) : pick(".:%#", noise(x, y)), pick(MUD, noise(y, x)));
      }
    }
  });
}
