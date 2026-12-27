/**
 * A grid of characters drawn on a canvas.
 *
 * Every character and colour pair is drawn once and then copied, which keeps a
 * full screen of about 12,000 cells cheap. The canvas is see-through where
 * nothing is drawn. Scenes stop while they are off screen, when the visitor
 * pauses them, and after one frame for visitors who ask for reduced motion.
 */

export interface Grid {
  readonly cols: number;
  readonly rows: number;
  /** Size of one cell in CSS pixels. */
  readonly cell: { width: number; height: number };
  /** Positions are rounded down to whole cells. */
  put(x: number, y: number, char: string, color: string): void;
  text(x: number, y: number, chars: string, color: string): void;
  /** Clears cells in one row, so that what comes next is not drawn over them. */
  wipe(x: number, y: number, width?: number): void;
}

/** Where the pointer is, in cells, or null when it is elsewhere. */
export interface Pointer {
  at: { x: number; y: number } | null;
  /** Latest presses, oldest first, stamped with scene time. */
  presses: { x: number; y: number; time: number }[];
}

type Scene = (grid: Grid, time: number, pointer: Pointer) => void;

const FPS = 14;
/** Widest grid to draw; larger screens get larger characters. */
const MAX_COLS = 190;
const PAUSE_EVENT = "scene:pause";

export function setPaused(paused: boolean) {
  document.dispatchEvent(new CustomEvent(PAUSE_EVENT, { detail: paused }));
}

export async function play(canvas: HTMLCanvasElement, scene: Scene) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const family = '"JetBrains Mono", monospace';
  await document.fonts.load(`700 12px ${family}`);

  const ratio = Math.min(2, window.devicePixelRatio || 1);
  const glyphs = new Map<string, HTMLCanvasElement>();
  const pointer: Pointer = { at: null, presses: [] };
  let cellW = 0;
  let cellH = 0;
  let cols = 0;
  let rows = 0;

  function measure() {
    const { width, height } = canvas.getBoundingClientRect();
    // Sized by the window, so that every canvas on a page has matching cells.
    const view = document.documentElement.clientWidth;
    const size = Math.max(view < 700 ? 5.4 : 7.2, view / MAX_COLS);
    canvas.width = Math.round(width * ratio);
    canvas.height = Math.round(height * ratio);
    if (size !== cellW) glyphs.clear();
    cellW = size;
    cellH = size * 1.78;
    cols = Math.ceil(width / cellW);
    rows = Math.ceil(height / cellH);
  }

  function glyph(char: string, color: string) {
    const key = char + color;
    let image = glyphs.get(key);
    if (!image) {
      image = document.createElement("canvas");
      image.width = Math.ceil(cellW * ratio);
      image.height = Math.ceil(cellH * ratio);
      const g = image.getContext("2d")!;
      g.scale(ratio, ratio);
      g.font = `700 ${cellW * 1.74}px ${family}`;
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.fillStyle = color;
      g.fillText(char, cellW / 2, cellH / 2);
      glyphs.set(key, image);
    }
    return image;
  }

  const grid: Grid = {
    get cols() { return cols; },
    get rows() { return rows; },
    get cell() { return { width: cellW, height: cellH }; },
    put(x, y, char, color) {
      x = Math.floor(x);
      y = Math.floor(y);
      if (char === " " || x < 0 || y < 0 || x >= cols || y >= rows) return;
      context.drawImage(glyph(char, color), Math.round(x * cellW * ratio), Math.round(y * cellH * ratio));
    },
    text(x, y, chars, color) {
      for (let i = 0; i < chars.length; i++) grid.put(x + i, y, chars[i], color);
    },
    wipe(x, y, width = 1) {
      x = Math.floor(x);
      // Rounded to whole pixels so that neighbouring cells leave no seams.
      const left = Math.round(x * cellW * ratio);
      const top = Math.round(Math.floor(y) * cellH * ratio);
      const right = Math.round((x + width) * cellW * ratio);
      const bottom = Math.round((Math.floor(y) + 1) * cellH * ratio);
      context.clearRect(left, top, right - left, bottom - top);
    },
  };

  const still = window.matchMedia("(prefers-reduced-motion: reduce)");
  let visible = true;
  let paused = false;
  let time = 0;
  let last = 0;
  let request = 0;

  function draw() {
    context!.clearRect(0, 0, canvas.width, canvas.height);
    scene(grid, time, pointer);
  }

  function tick(now: number) {
    request = requestAnimationFrame(tick);
    const elapsed = now - last;
    if (elapsed < 1000 / FPS) return;
    last = now;
    // A long gap means the scene was stopped; carry on from where it was.
    time += Math.min(elapsed, 200) / 1000;
    draw();
  }

  function update() {
    cancelAnimationFrame(request);
    if (visible && !paused && !still.matches) request = requestAnimationFrame(tick);
  }

  // Before any listener: turning a pointer into cells divides by the cell size.
  measure();
  // The parent, because links sit on top of the canvas.
  const area = canvas.parentElement ?? canvas;
  const toCell = (event: PointerEvent) => {
    const box = canvas.getBoundingClientRect();
    return { x: (event.clientX - box.left) / cellW, y: (event.clientY - box.top) / cellH };
  };
  area.addEventListener("pointermove", (event) => { pointer.at = toCell(event); });
  area.addEventListener("pointerleave", () => { pointer.at = null; });
  area.addEventListener("pointerdown", (event) => {
    pointer.presses = [...pointer.presses.slice(-3), { ...toCell(event), time }];
  });

  new ResizeObserver(() => { measure(); draw(); }).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; update(); }).observe(canvas);
  document.addEventListener(PAUSE_EVENT, (event) => { paused = (event as CustomEvent<boolean>).detail; update(); });
  still.addEventListener("change", update);
}

/** A repeatable random number from 0 to 1 for a pair of whole numbers. */
export function noise(x: number, y = 0) {
  let h = (Math.floor(x) * 374761393 + Math.floor(y) * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}
