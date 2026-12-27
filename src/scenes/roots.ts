/** The root down the side of the page, with a branch to every heading. */
import { limb, mix, packets, rootWidth, rootX } from "./wood";
import { play } from "./stage";

export function roots(canvas: HTMLCanvasElement) {
  const headings = [...document.querySelectorAll<HTMLElement>("[data-root]")];

  return play(canvas, (grid, time) => {
    const { cell, rows, cols } = grid;
    const top = canvas.getBoundingClientRect().top;
    const line = [];
    for (let y = 0; y <= rows + 1; y += 3) line.push({ x: rootX(grid, y), y });
    const width = rootWidth(grid);

    const twigs = headings.map((heading) => {
      const box = heading.getBoundingClientRect();
      const y = (box.top - top + Math.min(box.height / 2, 34)) / cell.height;
      const start = Math.max(0, y - (cols > 12 ? 5 : 3));
      return limb(grid, [
        { x: rootX(grid, start), y: start },
        { x: mix(rootX(grid, start), cols, 0.5), y: y - 1 },
        { x: cols - 2, y },
      ], width * 0.55, 0.5);
    });
    const main = limb(grid, line, width, width * 0.6);
    for (const twig of twigs) packets(grid, twig, time, 1, 9);
    packets(grid, main, time, Math.ceil(rows / 28), 14);
  });
}
