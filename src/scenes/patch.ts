/** The home page scene: networking skills patched through to everything else. */
import { BLUE, cable, GREEN, ORANGE, panel, PANEL_ROWS, PINK, PURPLE, RED, YELLOW, type Color } from "./cabling";
import { play } from "./stage";
import { ports, skills } from "../lib/site";

/** Which port each skill's cable runs to, drawn back to front. */
const RUNS: [skill: number, port: number, color: Color][] = [
  [0, 2, RED],
  [1, 0, BLUE],
  [2, 4, YELLOW],
  [3, 1, GREEN],
  [4, 3, ORANGE],
  [5, 7, PURPLE],
  [6, 5, PINK],
  [7, 6, RED],
];
/** How near the pointer has to be to push a cable, in cells. */
const REACH = 16;

export function patch(canvas: HTMLCanvasElement) {
  const hero = canvas.parentElement!;
  const links = [...hero.querySelectorAll<HTMLAnchorElement>("[data-port]")];
  const labels = ports.map(({ label }) => label);
  const cables = RUNS.map(() => ({ bend: 0, speed: 0 }));
  let lit = -1;
  let heard = -1;
  let placed = "";

  links.forEach((link, i) => {
    for (const type of ["pointerenter", "focus"]) link.addEventListener(type, () => { lit = i; });
    for (const type of ["pointerleave", "blur"]) link.addEventListener(type, () => { lit = -1; });
  });

  return play(canvas, (grid, time, pointer) => {
    const upper = Math.floor(grid.rows * 0.17);
    const lower = Math.floor(grid.rows - PANEL_ROWS - 3);

    // Keep the real links over the drawn ports.
    const place = `${lower * grid.cell.height}px ${PANEL_ROWS * grid.cell.height}px`;
    if (place !== placed) {
      placed = place;
      hero.style.setProperty("--ports-top", `${lower * grid.cell.height}px`);
      hero.style.setProperty("--ports-height", `${PANEL_ROWS * grid.cell.height}px`);
    }

    const from = panel(grid, upper, skills, time, false);
    const to = panel(grid, lower, labels, time, true, lit);
    const width = grid.cols < 130 ? 1.4 : 2;

    const press = pointer.presses.at(-1);
    const plucked = press && press.time !== heard ? press : null;
    if (press) heard = press.time;

    RUNS.forEach(([skill, port, color], i) => {
      const state = cables[i];
      const middle = (from[skill].x + to[port].x) / 2;
      const { at } = pointer;
      if (at && at.y > upper + PANEL_ROWS && at.y < lower) {
        const gap = at.x - (middle + state.bend);
        if (Math.abs(gap) < REACH) state.speed -= Math.sign(gap || 1) * (REACH - Math.abs(gap)) * 0.16;
      }
      // A tap plucks every cable, the nearest ones hardest.
      if (plucked) state.speed += Math.sign(middle - plucked.x || 1) * 60 / (6 + Math.abs(middle - plucked.x));
      state.speed = (state.speed - state.bend * 0.06) * 0.86;
      state.bend += state.speed;

      cable(grid, {
        from: from[skill],
        to: to[port],
        color,
        bend: Math.sin(time * 0.8 + i * 1.7) * 1.6 + state.bend * 1.6,
        width,
        busy: port === lit,
        plugs: [{ x: from[skill].x, y: from[skill].y - 1 }, { x: to[port].x, y: to[port].y - 1 }],
      }, time);
    });
  });
}
