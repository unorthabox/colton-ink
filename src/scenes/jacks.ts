/** The footer scene: the cables that ran down the page, plugged in at last. */
import { BLUE, cable, panel, PANEL_ROWS, RED, YELLOW } from "./cabling";
import { play } from "./stage";

const LABELS = ["LINKEDIN", "GITHUB", "RESUME"];
const COLORS = [RED, BLUE, YELLOW];

export function jacks(canvas: HTMLCanvasElement) {
  const footer = canvas.parentElement!;
  const runs = [...document.querySelectorAll<HTMLElement>(".runs i")];
  const links = [...footer.querySelectorAll<HTMLAnchorElement>("[data-port]")];
  let lit = -1;
  links.forEach((link, i) => {
    for (const type of ["pointerenter", "focus"]) link.addEventListener(type, () => { lit = i; });
    for (const type of ["pointerleave", "blur"]) link.addEventListener(type, () => { lit = -1; });
  });

  return play(canvas, (grid, time) => {
    const top = Math.floor(grid.rows - PANEL_ROWS);
    footer.style.setProperty("--ports-top", `${top * grid.cell.height}px`);
    footer.style.setProperty("--ports-height", `${PANEL_ROWS * grid.cell.height}px`);
    const to = panel(grid, top, LABELS, time, true, lit);
    // Pick each cable up exactly where the page's own cable ends. The farthest
    // jack goes first, so the short runs cross in front.
    for (let i = runs.length - 1; i >= 0; i--) {
      const { left, width } = runs[i].getBoundingClientRect();
      cable(grid, {
        from: { x: (left + width / 2) / grid.cell.width, y: 0 },
        to: to[i],
        color: COLORS[i],
        bend: Math.sin(time * 0.7 + i * 2) * 0.8,
        width: width / grid.cell.width,
        busy: i === lit,
        plugs: [{ x: to[i].x, y: to[i].y - 1 }],
      }, time);
    }
  });
}
