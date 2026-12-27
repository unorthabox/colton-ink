/** Ports, plugs and cables shared by the patch panel and the wall jacks. */
import { noise, type Grid } from "./stage";

export interface Point { x: number; y: number }
export interface Color { base: string; dark: string; light: string }

export const RED: Color = { base: "#d3261b", dark: "#8f130c", light: "#ff7d6e" };
export const BLUE: Color = { base: "#1553d6", dark: "#0c348c", light: "#7fa8ff" };
export const YELLOW: Color = { base: "#f0b400", dark: "#a87a00", light: "#ffd95a" };
export const GREEN: Color = { base: "#0a8f4b", dark: "#075c31", light: "#5fd696" };
export const ORANGE: Color = { base: "#ff6a13", dark: "#ab4204", light: "#ffb07d" };
export const PURPLE: Color = { base: "#7a2fc9", dark: "#4d1a85", light: "#bd8af2" };
export const PINK: Color = { base: "#e8479b", dark: "#97215f", light: "#ff9fcd" };

const STEEL = "#1b1e1d";
const EDGE = "#3a3f3d";
const JACK = [".-------.", "| ||||| |", "|       |", "'--._.--'"];
const NARROW_JACK = [".-----.", "|:::::|", "|     |", "'-._.-'"];
export const PANEL_ROWS = 10;
const JACK_ROW = 3;

/** Draws a panel with evenly spaced jacks and returns the centre of each. */
export function panel(grid: Grid, top: number, labels: string[], time: number, below: boolean, lit = -1): Point[] {
  const pitch = grid.cols / labels.length;
  grid.fill(0, top, grid.cols, PANEL_ROWS, STEEL);
  grid.fill(0, top, grid.cols, 1, EDGE);
  const narrow = pitch < 13;
  const jack = narrow ? NARROW_JACK : JACK;
  const half = Math.floor(jack[0].length / 2);
  return labels.map((label, i) => {
    const x = Math.floor(pitch * (i + 0.5));
    if (i === lit) grid.fill(x - Math.floor(pitch / 2), top, Math.floor(pitch), PANEL_ROWS, "#3b423f");
    grid.text(x - Math.floor(label.length / 2), top + (below ? 8 : 1), label, "#ffffff");
    jack.forEach((row, j) => grid.text(x - half, top + JACK_ROW + j, row, "#b9c2bd"));
    if (!narrow) {
      for (const side of [-1, 1]) {
        const on = noise(i + top, time * (5 + noise(i, side + 1) * 6) + side * 50) > 0.45;
        grid.put(x + side * 6, top + 5, "o", !on ? "#33403a" : side < 0 ? "#4dff88" : "#ffc93c");
      }
    }
    return { x, y: top + (below ? JACK_ROW + 1 : JACK_ROW + 2) };
  });
}

export interface Cable {
  from: Point;
  to: Point;
  color: Color;
  /** Sideways push on the middle of the cable, in cells. */
  bend: number;
  /** Body width in cells. */
  width: number;
  /** Draws more traffic when true. */
  busy?: boolean;
  /** Which ends have a plug on them. */
  plugs: Point[];
}

export function cable(grid: Grid, { from, to, color, bend, width, busy, plugs }: Cable, time: number) {
  const drop = to.y - from.y;
  const along = (t: number): Point => {
    const s = 1 - t;
    const x = s ** 3 * from.x + 3 * s * s * t * (from.x + bend) + 3 * s * t * t * (to.x + bend) + t ** 3 * to.x;
    const y = s ** 3 * from.y + 3 * s * s * t * (from.y + drop * 0.75) + 3 * s * t * t * (to.y - drop * 0.75) + t ** 3 * to.y;
    return { x, y };
  };

  const steps = Math.ceil((Math.abs(to.x - from.x) + drop) * 1.6);
  const left = -width / 2;
  // Edges first, so that the body always sits on top of them.
  for (let i = 0; i <= steps; i++) {
    const { x, y } = along(i / steps);
    grid.put(x + left - 0.8, y, "(", color.light);
    grid.put(x + left + width - 0.2, y, ")", color.dark);
  }
  for (let i = 0; i <= steps; i++) {
    const { x, y } = along(i / steps);
    grid.fill(x + left, y, width, 1, color.base);
  }
  const packets = busy ? 9 : 3;
  for (let i = 0; i < packets; i++) {
    const { x, y } = along((time * (busy ? 0.5 : 0.22) + i / packets + from.x * 0.013) % 1);
    grid.fill(x + left, y, width, 1, "#ffffff");
  }
  for (const plug of plugs) {
    const size = width > 1.5 ? 5 : 4;
    grid.fill(plug.x - Math.floor(size / 2), plug.y, size, 2, color.base);
    grid.fill(plug.x - Math.floor(size / 2), plug.y, 1, 2, color.dark);
  }
}
