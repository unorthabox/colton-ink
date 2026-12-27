/** The home page scene: sunset, someone fishing from a boat, and a big bass. */
import fishText from "./fish.txt?raw";
import { clamp, noise, pick, play, type Grid, type Pointer } from "./stage";

/**
 * The bass as text, tail on the left. Each digit is how light that part of the
 * fish is, from 0 (dark markings) to 9 (pale belly). Edit fish.txt to redraw it.
 */
const FISH = fishText.replace(/\n$/, "").split("\n");
const FISH_W = Math.max(...FISH.map((row) => row.length));
const FISH_H = FISH.length;
/** Eye and mouth, as fractions of the fish's size. */
const EYE = [0.833, 0.47];
const LIP = [0.93, 0.53];

const BOAT = [
  "     ___        ",
  "    _|_|_     _,",
  "     (oo)  _-'  ",
  "     /[]\\_/     ",
  "\\~~~~|__|~~~~~~/",
  " \\____________/ ",
];
const EYEBALL = ['.-"-.', "( @ )", "'-.-'"];

const SKY = ["#2a1a4a", "#4b2160", "#7c2a66", "#b33a5c", "#e25a47", "#ff8a3d", "#ffb84a", "#ffe08a"];
const WATER = ["#1f6f86", "#1a5f7a", "#164f6b", "#12405a", "#0f344b", "#0c293d"];
const SCALES = ["#2f4a1c", "#46661f", "#5f8226", "#7fa032", "#a5bd45", "#cbd563", "#e9ea93", "#fff8c8"];
const CREAM = "#fff0d0";

export function lake(canvas: HTMLCanvasElement, background: string) {
  let lean = 0;
  return play(canvas, background, (grid, time, pointer) => {
    const horizon = Math.round(grid.rows * 0.42);
    const sun = { x: grid.cols * 0.7, r: grid.rows * 0.17 };

    sky(grid, time, horizon, sun);
    pines(grid, horizon);
    water(grid, time, horizon, sun);
    ripples(grid, time, horizon, pointer);
    const rod = boat(grid, time, horizon);

    // The bass drifts, and leans toward the pointer.
    const target = pointer.at ? (pointer.at.x / grid.cols - 0.5) * 0.16 : 0;
    lean += (target - lean) * 0.06;
    const depth = grid.rows - horizon;
    const scale = Math.min(1, (grid.cols * 0.8) / FISH_W, (depth * 0.8) / FISH_H);
    const centre = grid.cols * (0.5 + Math.sin(time * 0.16) * 0.06 + lean);
    const top = horizon + depth * 0.54 - (FISH_H * scale) / 2 + Math.sin(time * 0.5);
    const lip = bass(grid, time, centre, top, scale);
    line(grid, rod, lip);
  });
}

function sky(grid: Grid, time: number, horizon: number, sun: { x: number; r: number }) {
  for (let y = 0; y < horizon; y++) {
    for (let x = 0; x < grid.cols; x++) {
      const distance = Math.hypot((x - sun.x) * grid.aspect, y - horizon + 1);
      if (distance < sun.r) {
        grid.put(x, y, pick("@%#&", noise(x, y)), distance < sun.r * 0.7 ? "#fff0b0" : "#ffd35c");
        continue;
      }
      const glow = (y / horizon) * 0.75 + Math.max(0, 1 - distance / (grid.rows * 0.75)) * 0.5;
      const clouds = Math.sin(x * 0.05 + y * 0.9 + time * 0.12) * 0.07 + Math.sin(x * 0.021 - y * 1.7 - time * 0.08) * 0.07;
      const light = glow + clouds + (noise(x, y) - 0.5) * 0.16;
      if (light < 0.3) {
        if (noise(x, y) > 0.992) grid.put(x, y, noise(y, x + Math.floor(time * 1.5)) > 0.3 ? "." : "+", "#8a7fb0");
        continue;
      }
      grid.put(x, y, " .-:~=+*#%"[clamp(Math.floor(light * 8), 0, 9)], SKY[clamp(Math.floor(light * 7.6 - 1), 0, 7)]);
    }
  }
}

function pines(grid: Grid, horizon: number) {
  for (let i = 0; i < grid.cols / 5; i++) {
    const x = Math.floor(i * 5 + noise(i) * 5);
    // Taller toward the edges, so the sun and the boat stay clear.
    const edge = Math.abs(x - grid.cols * 0.62) / grid.cols;
    const height = Math.floor((3 + noise(i, 3) * 8) * (grid.rows / 56) * Math.min(1.7, 0.25 + edge * 3.2));
    for (let k = 0; k < height; k++) {
      const half = Math.floor((k % 4) * 0.5 + k * 0.3);
      const y = horizon - height + k;
      for (let q = -half; q <= half; q++) {
        const char = k === 0 ? "^" : q === -half ? "/" : q === half ? "\\" : pick("#%&W", noise(x + q, y));
        grid.wipe(x + q, y);
        grid.put(x + q, y, char, noise(q, k) > 0.55 ? "#1d5a3c" : "#123c30");
      }
    }
  }
}

function water(grid: Grid, time: number, horizon: number, sun: { x: number; r: number }) {
  for (let y = horizon; y < grid.rows; y++) {
    const depth = (y - horizon) / (grid.rows - horizon);
    const glitter = (sun.r * 1.2 + (y - horizon) * 0.5) * (0.6 + 0.5 * noise(y, time * 2));
    for (let x = 0; x < grid.cols; x++) {
      const wave = Math.sin(x * 0.16 + time * 1.1 + y * 1.9) + Math.sin(x * 0.07 - time * 0.7 + y * 0.8);
      if (depth < 0.42 && wave > -0.1 && Math.abs(x - sun.x) < glitter && noise(x, y + Math.floor(time * 3)) > 0.3) {
        grid.put(x, y, wave > 1 ? "=" : "~", depth < 0.16 ? "#ffd35c" : depth < 0.28 ? "#ff9a4a" : "#c4585a");
      } else if (wave > 0.75 + depth * 0.9) {
        grid.put(x, y, wave > 1.5 ? "~" : "-", pick(WATER, depth * 1.08));
      } else if (noise(x, y) > 0.985) {
        grid.put(x, y, ".", WATER[3]);
      }
    }
  }
}

/** Rings where the visitor pressed the water. */
function ripples(grid: Grid, time: number, horizon: number, pointer: Pointer) {
  for (const press of pointer.presses) {
    const age = time - press.time;
    if (age > 3 || press.y < horizon) continue;
    for (const radius of [age * 11, age * 11 - 5]) {
      if (radius < 1) continue;
      for (let a = 0; a < Math.PI * 2; a += 0.7 / radius) {
        const y = press.y + Math.sin(a) * radius * 0.32;
        if (y >= horizon) grid.put(press.x + Math.cos(a) * radius, y, pick("o=~-.", age / 3), pick(["#d8f3f5", "#7cc3cf", "#1f6f86"], age / 3));
      }
    }
  }
}

/** Draws the boat and returns the tip of the rod. */
function boat(grid: Grid, time: number, horizon: number) {
  const x = Math.floor(grid.cols * (grid.cols < 110 ? 0.3 : 0.42) + Math.sin(time * 0.25) * 2);
  const y = horizon - 4 + Math.round(Math.sin(time * 0.9) * 0.45);
  // Clear a little sky so the hat reads against the trees.
  grid.wipe(x + 2, y - 1, 14, 5);
  BOAT.forEach((row, j) => {
    const color = j < 2 ? "#d98a4a" : j < 4 ? CREAM : "#c96f3a";
    [...row].forEach((char, i) => {
      if (char === " ") return;
      grid.wipe(x + i, y + j);
      grid.put(x + i, y + j, char, color);
    });
  });
  return { x: x + 15, y: y + 1 };
}

/** Draws the bass and returns where its lip is. */
function bass(grid: Grid, time: number, centre: number, top: number, scale: number) {
  const width = Math.floor(FISH_W * scale);
  const height = Math.floor(FISH_H * scale);
  const left = Math.floor(centre - width / 2);
  for (let x = 0; x < width; x++) {
    const along = x / width;
    // The swimming wave is strongest at the tail and gone by the head.
    const sway = Math.sin(along * 5 + time * 2.6) * (1 - along) ** 2 * 3.2 * scale;
    for (let y = -4; y < height + 4; y++) {
      const cell = FISH[Math.round((y - sway) / scale)]?.[Math.floor(x / scale)];
      if (!cell || cell === " ") continue;
      const light = Number(cell);
      const shade = Math.round(light * 0.78 - (1 - y / height) * 2 + 1);
      grid.wipe(left + x, top + y);
      grid.put(left + x, top + y, "..:-=+*#%@"[light], SCALES[clamp(shade, 0, 7)]);
    }
  }

  const eyeX = left + width * EYE[0];
  const eyeY = top + height * EYE[1];
  if (scale > 0.7) {
    grid.wipe(eyeX - 3, eyeY - 1, 7, 3);
    EYEBALL.forEach((row, j) => grid.text(eyeX - 2, eyeY - 1 + j, row, j === 1 ? "#ffffff" : "#ffd35c"));
  } else {
    grid.wipe(eyeX - 1, eyeY, 3);
    grid.text(eyeX - 1, eyeY, "(@)", "#ffffff");
  }
  return { x: left + width * LIP[0], y: top + height * LIP[1] };
}

function line(grid: Grid, from: { x: number; y: number }, to: { x: number; y: number }) {
  // Runs out from the rod, then drops: it has to clear the fish's back.
  let before = from.x;
  for (let y = Math.floor(from.y); y < to.y; y++) {
    const t = (y - from.y) / (to.y - from.y);
    const x = from.x + (to.x - from.x) * (1 - (1 - t) ** 2.4);
    const slope = x - before;
    before = x;
    // Fill sideways where the line runs flatter than one cell per row.
    const steps = Math.max(1, Math.round(Math.abs(slope) / 1.5));
    for (let s = 0; s < steps; s++) {
      const at = x - slope * (s / steps);
      grid.wipe(at, y);
      grid.put(at, y, Math.abs(slope) < 0.45 ? "|" : Math.abs(slope) > 3 ? "-" : slope > 0 ? "\\" : "/", CREAM);
    }
  }
}
