/**
 * The dungeon on the home page: a small platform game on a low resolution
 * canvas, scaled up with CSS. The gold blocks are real links laid over the
 * canvas, so the page works without playing. Hitting or clicking one pauses the
 * game and scrolls to its section; "Resume game" returns to the same spot.
 *
 * Positions are in game pixels. x runs from 0 to WW, and heights are measured
 * up from the floor. T is game time in seconds and stops while paused.
 */
const hero = document.querySelector(".hero"),
  cv = document.querySelector("canvas"),
  c0 = cv.getContext("2d"),
  say = document.querySelector(".say p"),
  still = matchMedia("(prefers-reduced-motion:reduce)").matches,
  tags = Object.fromEntries([...document.querySelectorAll(".tag")].map((e) => [e.dataset.k, e]));
const INK = "#150f1f",
  WW = 1232;
let c = c0,
  px = 4,
  W = 300,
  H = 190,
  G = 140,
  cam = 0,
  T = 0,
  wall,
  glowS;
const R = (k, x, y, w, h) => {
    c.fillStyle = k;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  },
  rnd = (i) => Math.abs(Math.sin(i * 127.1 + 3.7) * 43758.5) % 1;
const B = (k, x, y, w, h, hi, lo) => {
  R(INK, x - 1, y - 1, w + 2, h + 2);
  R(k, x, y, w, h);
  if (hi) R(hi, x, y, w, 1);
  if (lo) R(lo, x, y + h - 1, w, 1);
};
// stone courses, used by every wall in the level
const stone = (x, y, w, h, a, b, m, s = 0) => {
  R(m, x, y, w, h);
  for (let j = 0; j * 6 < h; j++)
    for (let i = -1; i * 11 < w; i++) {
      const bx = Math.max(0, i * 11 + (j % 2) * 5),
        ex = Math.min(w, i * 11 + (j % 2) * 5 + 10),
        q = rnd(i * 7 + j * 31 + s);
      if (ex <= bx) continue;
      const bh = Math.min(5, h - j * 6);
      R(q > 0.72 ? b : a, x + bx, y + j * 6, ex - bx, bh);
      if (q > 0.86) R(b, x + bx, y + j * 6, ex - bx, 1);
    }
};
const mk = (w, h, f) => {
  const o = document.createElement("canvas");
  o.width = w;
  o.height = h;
  const q = c;
  c = o.getContext("2d");
  f();
  c = q;
  return o;
};
const PLAT = [
    [140, 44, 28],
    [208, 42, 24],
    [262, 50, 48],
    [464, 26, 22],
    [650, 44, 28],
    [712, 38, 48],
    [790, 48, 28],
    [1054, 48, 28],
  ],
  LAVA = [452, 500];
const BL = {
  about: { x: 162, b: 66 },
  resume: { x: 287, b: 87 },
  projects: { x: 672, b: 66 },
  models: { x: 814, b: 66 },
  games: { x: 1078, b: 66 },
};
for (const k in BL) Object.assign(BL[k], { k, t: -9, on: 0 });
const BW = 34,
  BH = 34;
const LAND = [...PLAT, ...Object.values(BL).map((b) => [b.x - 17, 34, b.b + 34])];
const ZONE = {
  about: [14, 106, 96],
  resume: [326, 104, 78],
  projects: [520, 120, 84],
  models: [862, 96, 92],
  games: [1108, 100, 90],
};
const size = () => {
  const w = hero.clientWidth,
    h = hero.clientHeight;
  px = w < 700 ? 2.5 : Math.max(3, Math.floor(h / 194));
  W = Math.ceil(w / px);
  H = Math.ceil(h / px);
  G = H - (w < 700 ? 66 : 46);
  cv.width = W;
  cv.height = H;
  cv.style.width = W * px + "px";
  cv.style.height = H * px + "px";
  for (const k in tags)
    Object.assign(tags[k].style, {
      width: BW * px + "px",
      height: BH * px + "px",
      fontSize: Math.round(px * (px < 3 ? 5.4 : 5)) + "px",
    });
  // back wall with arched windows cut out of it
  wall = mk(150, G, () => {
    stone(0, 0, 150, G, "#3d3150", "#4a3c60", "#2c2240");
    for (let y = 0; y < G; y += 1) {
      if (y < G * 0.3) R(`rgba(21,15,31,${(0.62 * (1 - y / (G * 0.3))).toFixed(2)})`, 0, y, 150, 1);
    }
    const x = 44,
      w = 58,
      top = G - 104,
      bot = G - 34;
    const inset = (e, k) => {
      for (let y = top - e; y < bot + e; y++) {
        const u = y - top + e,
          r = w / 2 + e,
          s = u < r ? Math.sqrt(r * r - (r - u) * (r - u)) : r;
        if (k) R(k, x + w / 2 - s, y, s * 2, 1);
        else c.clearRect(Math.round(x + w / 2 - s), y, Math.round(s * 2), 1);
      }
    };
    inset(5, INK);
    inset(4, "#6a5a80");
    inset(1, INK);
    inset(0);
    for (const q of [14, 28, 43]) {
      R(INK, x + q, top + 2, 2, bot - top - 2);
    }
    R(INK, x, top + 34, w, 2);
    R("#6a5a80", x - 8, bot + 2, w + 16, 4);
    R(INK, x - 8, bot + 6, w + 16, 1);
    for (const q of [4, 134]) {
      R(INK, q - 1, 0, 14, G);
      R("#54466c", q, 0, 12, G);
      R("#6a5a80", q, 0, 3, G);
      R("#3d3150", q + 9, 0, 3, G);
      for (let y = 9; y < G; y += 16) R(INK, q, y, 12, 1);
      R(INK, q - 4, G - 10, 20, 10);
      R("#6a5a80", q - 3, G - 9, 18, 9);
    }
  });
  glowS = [
    ["#ff8a2a", 34],
    ["#ffb04a", 22],
    ["#5fe0b0", 20],
    ["#ff5a1e", 44],
    ["#5fc8ff", 26],
  ].map(([k, r]) =>
    mk(r * 2, r * 2, () => {
      for (let q = 4; q > 0; q--) {
        c.globalAlpha = 0.1;
        c.fillStyle = k;
        const e = (r * q) / 4;
        for (let j = -e; j < e; j++) {
          const s = Math.sqrt(e * e - j * j);
          c.fillRect(Math.round(r - s), Math.round(r + j), Math.round(s * 2), 1);
        }
      }
    }),
  );
};
new ResizeObserver(size).observe(hero);
size();
const glow = (i, x, y) => {
  const g = glowS[i];
  c.globalCompositeOperation = "lighter";
  c.drawImage(g, Math.round(x - g.width / 2), Math.round(y - g.height / 2));
  c.globalCompositeOperation = "source-over";
};
const HERO = [
    "h............h",
    "hH..........Hh",
    "hHh.ssssss.hHh",
    ".hHssSyySSsHh.",
    "..hsSSyySSSh..",
    "...sSSyySSSs..",
    "...sSoooooooo.",
    "...sSoeeooeeo.",
    "...sSSoooooSs.",
    "...ssSSoSoSo..",
    "..bssSSSSSss..",
    ".SSbbbyybbbSS.",
    ".SSbbyyyybbSS.",
    "...kkkyykkk...",
    "...bbbbbbbb...",
  ],
  LEG = [
    ["...sss..sss...", "...ooo..oooo.."],
    ["..sss....sss..", "..ooo....oooo."],
    [".....ssss.....", ".....ooooo...."],
    ["...sssssssss..", "..ooo...oooo.."],
  ],
  COL = {
    h: "#b09a72",
    H: "#f3e6c4",
    s: "#5d6883",
    S: "#aebace",
    o: INK,
    e: "#8fe8ff",
    b: "#3f63c8",
    y: "#ffd23e",
    k: "#6b3f22",
  },
  EN = {
    "": { b: "#dbe3ee", t: "#ffffff", arc: ["#ffffff", "#cfe9ff", "#7f9bd6"], e: "#8fe8ff" },
    fire: { b: "#ff8a2a", t: "#ffe48a", arc: ["#fff3b0", "#ffb04a", "#ff5a1e"], e: "#ffb04a" },
    ice: { b: "#8fe8ff", t: "#ffffff", arc: ["#ffffff", "#b5f3ff", "#4fb4e8"], e: "#6ff0ff" },
  };
const PILE = [
  "......wwww......",
  ".....wwwwww.....",
  ".....woowoo.....",
  ".ww..wwwwow..w..",
  "wwwg.wowowg.wwg.",
  ".gwwwggwwggwwwww",
  "wwgwwwwggwwwgwww",
];
const SK = [
    "...wwwwww...",
    "..wwwwwwww..",
    "..wwwoowoo..",
    "..wwwoowoo..",
    "..wwwwwoww..",
    "...wwowowo..",
    ".....gg.....",
    "..wwwwwwww..",
    "..w.gwwg.w..",
    "..w.wggw.w..",
    "..g.gwwg.g..",
    ".....gg.....",
    "...wwwwww...",
  ],
  SL = [
    ["...ww..ww...", "...w....w...", "..www..www.."],
    ["..ww....ww..", "..w......w..", "..www....www"],
    ["....www.....", "....ww......", "....wwww...."],
  ],
  SC = { w: "#efe6cc", g: "#b9ab8c", o: INK },
  CAP = [".y..y..y....", ".yyyyyyyyy.."],
  CC = { ...SC, y: "#ffd23e", w: "#f0d6c4", g: "#b98a80" };
const bank = {},
  spr = (key, rows, x, y, fl, col) => {
    const o = (bank[key + fl] ??= mk(rows[0].length + 2, rows.length + 2, () => {
      const p = (dx, dy, k) =>
        rows.forEach((r, j) =>
          [...r].forEach((q, i) => {
            if (q !== ".") R(k || col[q], (fl ? r.length - 1 - i : i) + 1 + dx, j + 1 + dy, 1, 1);
          }),
        );
      for (const [u, v] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ])
        p(u, v, INK);
      p(0, 0);
    }));
    c.drawImage(o, Math.round(x) - 1, Math.round(y) - 1);
  };
const blade = (x, y, a, l, f, k, k2) => {
  const u = Math.cos(a) * f,
    v = Math.sin(a);
  for (const [e, q] of [
    [2, INK],
    [0, k],
  ])
    for (let i = e ? -1 : 0; i < l + (e ? 1 : 0); i++) {
      const h = !e && i < 3;
      R(h ? "#8a4f10" : !e && i > l - 3 ? k2 : q, x + u * i - e / 2, y + v * i - e / 2, 2 + e, 2 + e);
    }
  R("#ffd23e", x + u * 3 - v * 3, y + v * 3 + u * 3, 2, 2);
  R("#ffd23e", x + u * 3 + v * 3, y + v * 3 - u * 3, 2, 2);
};
const heart = (x, y, on) => {
  R(INK, x - 1, y - 1, 9, 8);
  R(on ? "#e8445a" : "#4d4266", x, y, 3, 3);
  R(on ? "#e8445a" : "#4d4266", x + 4, y, 3, 3);
  R(on ? "#e8445a" : "#4d4266", x, y + 2, 7, 2);
  R(on ? "#e8445a" : "#4d4266", x + 1, y + 4, 5, 1);
  R(on ? "#e8445a" : "#4d4266", x + 2, y + 5, 3, 1);
  if (on) R("#ffb3bd", x + 1, y, 1, 1);
};
// skeletons stand guard, and each gate stays shut until its guards fall
const mob = (s, x, a, b, hp = 2, cap = 0) => ({
    s,
    x0: x,
    x,
    a,
    b,
    hp,
    max: hp,
    cap,
    f: 1,
    vx: 0,
    st: 0,
    hurt: -9,
    at: -9,
    cd: 0,
    dead: -9,
    alive: 1,
    beat: 0,
    ice: -9,
    burn: null,
  }),
  MOBS = [
    mob(0, 172, 140, 187),
    mob(1, 352, 322, 392),
    mob(1, 408, 340, 428),
    mob(2, 545, 530, 600),
    mob(2, 610, 560, 640),
    mob(2, 716, 650, 758, 4, 1),
  ],
  GATE = [
    { x: 196, s: 0, t: null },
    { x: 439, s: 1, t: null },
    { x: 771, s: 2, t: null },
  ];
let orbs = [],
  shots = [],
  drops = 0;
const left = (s) => MOBS.filter((m) => m.s === s && !m.beat).length,
  shut = (g) => g.t === null || T - g.t < 0.3,
  stage = () => (P.x < 196 ? 0 : P.x < 439 ? 1 : P.x < 771 ? 2 : 3);
const reset = () => {
  for (const m of MOBS)
    Object.assign(m, { x: m.x0, hp: m.max, alive: 1, beat: 0, dead: -9, cd: 0, at: -9, ice: -9, burn: null });
  for (const g of GATE) g.t = null;
  for (const k in BL) BL[k].on = 0;
  orbs = [];
  shots = [];
  P.en = "";
};
let coins = [],
  bits = [];
const P = {
    hp: 3,
    inv: -9,
    sw: -9,
    kb: -9,
    kv: 0,
    x: 124,
    y: 0,
    vx: 0,
    vy: 0,
    f: 0,
    step: 0,
    g: 1,
    hot: -9,
    want: -9,
    off: -9,
  },
  keys = {};
let auto = !still,
  dir = 1,
  goal = null,
  lastIn = -99,
  going = 0;
const talk = (s) => {
  if (say.textContent !== s) say.textContent = s;
};
const NAME = {
  about: "About me",
  resume: "Resume",
  projects: "Side projects",
  models: "3D models",
  games: "Games",
};
// state: 0 playing, 1 block hit and the world holds still, 2 paused, 3 scrolling back up to play
const back = document.querySelector(".back");
let state = 0,
  pausedAt = 0;
const set = (s) => {
  state = s;
  if (s) for (const q in keys) delete keys[q];
  if (s === 2) {
    pausedAt = performance.now();
    P.want = -9;
    goal = null;
    talk("Paused. Your spot is saved.");
  }
  back.hidden = s < 2;
  hero.classList.toggle("paused", s > 1);
};
const play = () => {
  if (state < 2) return;
  state = 3;
  if (scrollY > 7) scrollTo({ top: 0 });
};
const ready = () => {
  if (state === 2 && performance.now() - pausedAt > 1200 && scrollY < innerHeight * 0.4) play();
  return !state;
};
back.addEventListener("click", play);
addEventListener("keydown", (e) => {
  if (e.key === "Escape") play();
});
document.querySelectorAll(".hero nav a").forEach((a) => {
  if (a.hash)
    a.addEventListener("click", () => {
      if (!auto) {
        clearTimeout(going);
        going = 0;
        set(2);
      }
    });
});
const go = (k) => {
  going = 0;
  set(2);
  const s = document.getElementById(k);
  s.tabIndex = -1;
  s.focus({ preventScroll: true });
  s.scrollIntoView();
};
const hit = (k, open) => {
  const b = BL[k];
  b.t = T;
  b.on = 1;
  coins.push({ x: b.x, b: b.b, t: T });
  for (let i = 0; i < 10; i++)
    bits.push({
      x: b.x + (i - 4.5) * 5,
      y: -b.b,
      vx: (i - 4.5) * 11,
      vy: -50 - rnd(i + T) * 70,
      t: T,
      k: i % 2 ? "#ffd23e" : "#e09a1c",
    });
  talk(open ? "Opening " + NAME[k] + "." : NAME[k]);
  if (open) {
    set(1);
    goal = null;
    clearTimeout(going);
    if (still) go(k);
    else going = setTimeout(go, 620, k);
  }
};
const user = () => {
  if (auto) {
    auto = false;
    P.hp = 3;
    ret = null;
  }
  lastIn = T;
  goal = null;
};
let ret = null;
const swing = () => {
  if (T - P.sw > 0.32) {
    P.sw = T;
    P.cut = new Set();
    if (P.en)
      shots.push({
        x: P.x + (P.f ? -14 : 14),
        y: P.y - 8,
        d: P.f ? -1 : 1,
        t: T + 0.05,
        k: P.en,
        cut: P.cut,
      });
  }
};
const jump = () => {
  P.want = T;
};
const leap = () => {
  P.vy = -200;
  P.g = 0;
  P.off = -9;
  P.want = -9;
};
const near = () => {
  for (const k in ZONE) {
    const [x, w] = ZONE[k];
    if (P.x > x - 6 && P.x < x + w + 6) return k;
  }
  for (const k in BL) if (Math.abs(P.x - BL[k].x) < 34) return k;
  return "";
};
addEventListener("keydown", (e) => {
  if (scrollY > innerHeight * 0.6) return;
  const k = e.key === "a" ? "ArrowLeft" : e.key === "d" ? "ArrowRight" : e.key;
  if (e.ctrlKey || e.metaKey) return;
  if (
    state &&
    (["ArrowLeft", "ArrowRight", "ArrowUp", "w"].includes(k) ||
      (k === " " && document.activeElement.tagName !== "BUTTON"))
  ) {
    e.preventDefault();
    if (e.repeat || !ready()) return;
  }
  if (k === "ArrowLeft" || k === "ArrowRight") {
    e.preventDefault();
    user();
    keys[k] = 1;
  } else if (k === "ArrowUp" || k === "w") {
    e.preventDefault();
    if (!e.repeat) {
      user();
      jump();
    }
  } else if (k === " " && document.activeElement.tagName !== "BUTTON") {
    e.preventDefault();
    if (!e.repeat) {
      user();
      swing();
    }
  }
});
addEventListener("keyup", (e) => {
  delete keys[{ a: "ArrowLeft", d: "ArrowRight" }[e.key] || e.key];
});
addEventListener("blur", () => {
  for (const q in keys) delete keys[q];
});
for (const k in tags)
  tags[k].addEventListener("click", (e) => {
    if (e.ctrlKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    user();
    hit(k, 1);
  });
cv.addEventListener("pointerdown", (e) => {
  if (!ready()) return;
  const b = cv.getBoundingClientRect(),
    x = (e.clientX - b.left) / px + cam,
    y = (e.clientY - b.top) / px,
    foe = MOBS.find((m) => m.alive && Math.abs(m.x - x) < 12 && y > G - 24 && y < G + 4);
  if (foe) {
    user();
    if (Math.abs(foe.x - P.x) < 30) {
      P.f = foe.x < P.x;
      swing();
    } else goal = foe.x + (foe.x > P.x ? -20 : 20);
    return;
  }
  for (const k in ZONE) {
    const [a, w, h] = ZONE[k];
    if (x > a && x < a + w && y > G - h && y < G) {
      user();
      hit(k, 1);
      return;
    }
  }
  user();
  if (Math.abs(x - P.x) < 14 || y < G - 50) jump();
  goal = Math.max(12, Math.min(WW - 20, x));
});
// Holding a button, or the gap between two, must not start a text selection or
// open the long press menu. The buttons listen to pointer events, which still fire.
const pad = document.querySelector(".pad");
pad.addEventListener("touchstart", (e) => e.preventDefault(), { passive: false });
pad.addEventListener("contextmenu", (e) => e.preventDefault());
document.querySelectorAll(".pad button").forEach((b) => {
  const k = b.dataset.k,
    on = (e) => {
      e.preventDefault();
      if (!ready()) return;
      user();
      k === "u" ? jump() : k === "s" ? swing() : (keys[k] = 1);
    },
    off = () => delete keys[k];
  b.addEventListener("pointerdown", on);
  for (const n of ["pointerup", "pointercancel", "pointerleave"]) b.addEventListener(n, off);
  b.addEventListener("click", (e) => {
    if (e.detail === 0 && ready()) {
      user();
      k === "u" ? jump() : k === "s" ? swing() : (goal = P.x + (k === "ArrowLeft" ? -40 : 40));
    }
  });
});
// ---- set pieces
const fire = (x, y, s = 1) => {
  const a = Math.floor(T * 9 + x) % 3;
  R("#ff5a1e", x - 3 * s, y - 5 * s, 6 * s, 6 * s);
  R("#ff8a2a", x - 2 * s, y - (7 + a) * s, 4 * s, (7 + a) * s);
  R("#ffd23e", x - s, y - (4 + (a % 2)) * s, 2 * s, (4 + (a % 2)) * s);
};
const torch = (x, h) => {
  const y = G - h;
  R(INK, x - 2, y, 5, 12);
  R("#8a5a34", x - 1, y + 1, 3, 10);
  B("#7d7296", x - 4, y - 2, 9, 3);
  fire(x, y - 2);
  glow(Math.sin(T * 11 + x) > -0.3 ? 0 : 1, x, y - 6);
};
const crystals = (x, k) => {
  const [a, b, d] = k ? ["#8a6be0", "#c9b3ff", "#5a3fa8"] : ["#3fbf95", "#b5ffe4", "#247a63"];
  for (const [u, w, h] of [
    [-9, 5, 13],
    [6, 5, 17],
    [-3, 7, 27],
    [12, 4, 9],
  ]) {
    const X = x + u;
    for (let j = 0; j < h; j++) {
      const e = Math.min(w, 1 + j * 1.4) / 2;
      R(INK, X + w / 2 - e - 1, G - h + j, e * 2 + 2, 1);
      R(a, X + w / 2 - e, G - h + j, e * 2, 1);
      R(b, X + w / 2 - e, G - h + j, Math.max(1, e * 0.7), 1);
      R(d, X + w / 2 + e - 1, G - h + j, 1, 1);
    }
  }
  glow(k ? 1 : 2, x + 1, G - 14);
  const q = (T * 0.6 + x * 0.1) % 2;
  if (q < 0.3) {
    R("#fff", x - 1, G - 24, 1, 5);
    R("#fff", x - 3, G - 22, 5, 1);
  }
};
const pillar = (x, h) => {
  B("#6a5f84", x - 9, G - 4, 18, 4, "#a39bb8");
  R(INK, x - 7, G - h, 14, h - 4);
  R("#766c90", x - 6, G - h + 1, 12, h - 5);
  R("#a39bb8", x - 6, G - h + 1, 3, h - 5);
  R("#54466c", x + 3, G - h + 1, 3, h - 5);
  for (let y = G - h + 9; y < G - 6; y += 10) R(INK, x - 6, y, 12, 1);
  R("#3d3150", x - 6, G - h, 4, 3);
  R("#3d3150", x + 1, G - h, 2, 5);
  R("#5b8149", x - 6, G - 12, 3, 6);
  B("#766c90", x + 8, G - 6, 8, 6, "#a39bb8");
};
const GH = [
    "..W..............",
    ".WW.......a......",
    ".WwW.....ab......",
    "WWwwW....ab......",
    "WwwwwW...abb.....",
    "WwwwwwW..dbb.aabb",
    "WwwWwwwW..dbaabbb",
    "WwwWwwwwW..aabbbb",
    "WwwWwwwwwW.addbbb",
    "WwwwWwwwwwWaeeddb",
    "WwwwWwwwwwwabeeeb",
    "WwwwWwwwwwwdbbbbd",
    ".WwwWwwwwwaabdddd",
    ".WwwwWwwwaabbdtdd",
    ".W.wwWwwaabbbbddd",
    ".W..wWwaabbbdabbb",
    "..W.wWwabbbddabbb",
    "....w.aabbdd.aabb",
    "....w.abbbd..abbb",
    "......abbdaabbddb",
    ".....aabbaabbbbdd",
    ".....abbbabbbbbdd",
    ".....abbdabmbbbdd",
    ".....abbddmmbbddd",
    "....aabbddabbbddd",
    "....ababdababbddd",
    "....tdtdtdtdt.dd.",
  ],
  GA = GH.map(
    (r) =>
      r +
      [...r]
        .reverse()
        .map((k) => (k === "a" ? "b" : k === "b" ? "c" : k))
        .join(""),
  ),
  GC = {
    a: "#8c99b2",
    b: "#66728c",
    c: "#525d77",
    d: "#323a52",
    W: "#77839c",
    w: "#2b3149",
    t: "#f3e6c4",
    m: "#5b8149",
  };
const gargoyle = (x) => {
  const near = Math.abs(P.x - x) < 62,
    y = G - 25;
  B("#54466c", x - 14, G - 5, 28, 5, "#8b82a3");
  stone(x - 9, G - 20, 18, 15, "#6a5f84", "#7d7296", "#3d3150", x);
  R(INK, x - 10, G - 20, 1, 15);
  R(INK, x + 9, G - 20, 1, 15);
  B("#7d7296", x - 15, y, 30, 5, "#a39bb8");
  R("#5b8149", x - 15, y, 7, 2);
  R("#5b8149", x - 13, y + 2, 2, 4);
  R("#5b8149", x + 7, y, 5, 1);
  if (near) glow(1, x, y - 17);
  spr("garg" + (near ? 1 : 0), GA, x - 17, y - 27, 0, { ...GC, e: near ? "#ff5a1e" : "#1d2236" });
};
const barrels = (x) => {
  const b = (X, Y) => {
    R(INK, X - 1, Y - 1, 14, 16);
    R("#8a5a34", X, Y, 12, 14);
    R("#a8733f", X + 2, Y, 3, 14);
    R("#5f3a22", X + 9, Y, 3, 14);
    R("#7d7296", X, Y + 3, 12, 2);
    R("#7d7296", X, Y + 10, 12, 2);
  };
  b(x - 13, G - 14);
  b(x + 1, G - 14);
  b(x - 6, G - 29);
};
const rack = (x) => {
  R(INK, x - 14, G - 31, 3, 31);
  R("#7a4a2c", x - 13, G - 30, 1, 30);
  R(INK, x + 12, G - 31, 3, 31);
  R("#7a4a2c", x + 13, G - 30, 1, 30);
  B("#7a4a2c", x - 13, G - 24, 27, 3, "#a36a3e");
  B("#7a4a2c", x - 13, G - 9, 27, 3, "#a36a3e");
  for (const [u, k] of [
    [-8, "#dbe3ee"],
    [0, "#c3cddd"],
    [8, "#dbe3ee"],
  ]) {
    R(INK, x + u - 2, G - 35, 4, 31);
    R(k, x + u - 1, G - 34, 2, 22);
    R("#ffd23e", x + u - 3, G - 13, 6, 2);
    R("#8a4f10", x + u - 1, G - 11, 2, 6);
  }
};
const candles = (x) => {
  for (const [u, h] of [
    [-9, 7],
    [-4, 13],
    [1, 9],
    [6, 16],
    [11, 5],
  ]) {
    R(INK, x + u - 1, G - h - 1, 5, h + 1);
    R("#efe6cc", x + u, G - h, 3, h);
    R("#cdbf98", x + u + 2, G - h, 1, h);
    const f = Math.floor(T * 8 + u) % 2;
    R("#ff8a2a", x + u, G - h - 4 - f, 3, 4);
    R("#ffd23e", x + u + 1, G - h - 4, 1, 3);
  }
  glow(1, x + 2, G - 15);
};
const HALF = [
    "..........Y",
    "..........Y",
    ".........LM",
    "........LMM",
    ".......LMMM",
    ".......LMMY",
    ".......YYYY",
    ".......Mooo",
    ".......Meeo",
    ".......LMoo",
    ".......LMMo",
    "........LMo",
    "...YYY..YYY",
    "..YLLMYrMLY",
    ".YLLMMMYMLL",
    ".YLMMMDYMLL",
    ".YMMMDDYLML",
    "..YYYYYrYMY",
    "...LMD.rLMY",
    "...LMD.rLMM",
    "...YYY.rMMM",
    "...LMD..YYY",
    "....LMD.rDD",
    ".....LMDLMR",
    "......YYLMR",
    ".......LMMD",
    ".......LMMD",
    ".......YYYD",
    ".......LMM.",
    "......YLMD.",
    "......YYYY.",
    ".......LMD.",
    ".......LMD.",
    "......LLMD.",
    ".....YYYYY.",
  ],
  FULL = HALF.map(
    (r) =>
      r +
      [...r]
        .reverse()
        .map((k) => ({ L: "M", M: "D", Y: "y" })[k] || k)
        .join(""),
  ),
  AC = {
    Y: "#f0bd45",
    y: "#b07c1e",
    L: "#8391b3",
    M: "#4e5877",
    D: "#333a54",
    r: "#7d1f36",
    R: "#a82f49",
    o: INK,
  };
const armor = (x) => {
  const y = G - 5,
    near = Math.abs(P.x - x) < 46;
  B("#4d4266", x - 12, G - 5, 24, 5, "#8b82a3");
  R("#f0bd45", x - 4, G - 3, 8, 2);
  // cape, then the plate, then a greatsword planted point down
  if (near) glow(1, x, y - 27);
  for (let j = 3; j < 25; j++) {
    const w = 14 + j * 0.28;
    R(INK, x - w / 2 - 1, y - 26 + j, w + 2, 1);
    R(j % 7 < 5 ? "#7d1f36" : "#64182b", x - w / 2, y - 26 + j, w, 1);
  }
  spr("armor" + (near ? 1 : 0), FULL, x - 11, y - 35, 0, { ...AC, e: near ? "#ff5a3e" : "#7a2a34" });
  R(INK, x - 2, y - 19, 4, 20);
  R("#dbe3ee", x - 1, y - 13, 1, 13);
  R("#93a0ba", x, y - 13, 1, 13);
  R(INK, x - 6, y - 15, 12, 4);
  R("#f0bd45", x - 5, y - 14, 10, 2);
  R("#6b3f22", x - 1, y - 18, 2, 4);
  R(INK, x - 2, y - 21, 4, 3);
  R("#ffe08a", x - 1, y - 20, 2, 2);
};
const chain = (x, l, w = 0) => {
  for (let i = 0; i < l; i += 5) {
    const o = Math.round(Math.sin(T * 1.1 + x) * i * 0.03);
    R(INK, x - 1 + o, i, 4, 5);
    R(i % 10 ? "#7d7296" : "#5b5072", x + o, i + 1, 2, 3);
  }
  if (w) {
    const o = Math.round(Math.sin(T * 1.1 + x) * l * 0.03);
    B("#5b5072", x - 6 + o, l, 14, 12, "#7d7296");
    R(INK, x - 4 + o, l + 3, 10, 7);
    fire(x + 1 + o, l + 9);
    glow(1, x + 1 + o, l + 5);
  }
};
const skull = (x) => {
  R(INK, x - 1, G - 8, 10, 8);
  R("#e9dcc0", x, G - 7, 8, 5);
  R("#e9dcc0", x + 1, G - 2, 6, 2);
  R(INK, x + 1, G - 6, 2, 2);
  R(INK, x + 5, G - 6, 2, 2);
  R(INK, x + 3, G - 2, 1, 2);
};
const banner = (x, y, k, l = 26) => {
  B(k, x, y, 12, l);
  R("#ffd23e", x + 2, y + 2, 8, 1);
  R("#ffd23e", x + 4, y + 8, 4, 6);
  R("#3d3150", x + 4, y + l - 3, 4, 4);
};
const S1 = "#8b82a3",
  S2 = "#a39bb8",
  SM = "#5b5072";
const castle = () => {
  const x = 14,
    top = G - 66;
  const near = Math.max(0, 1 - Math.abs(P.x - 66) / 70);
  // keep behind the gatehouse
  B(SM, x + 34, G - 92, 38, 40);
  stone(x + 34, G - 92, 38, 40, "#766c90", "#8b82a3", "#514668", 5);
  for (let i = 0; i < 4; i++) B("#766c90", x + 33 + i * 11, G - 98, 6, 6, S2);
  R(INK, x + 49, G - 84, 8, 12);
  R("#ffd23e", x + 50, G - 83, 6, 10);
  R(INK, x + 52, G - 83, 1, 10);
  const fl = Math.floor(T * 5) % 2;
  R(INK, x + 52, G - 116, 2, 18);
  R("#e8445a", x + 54, G - 115 + fl, 12, 4);
  R("#e8445a", x + 54, G - 112 + fl, 8, 3);
  // curtain wall
  R(INK, x + 15, G - 53, 76, 53);
  stone(x + 16, G - 52, 74, 52, S1, S2, SM, 1);
  for (let i = 0; i < 7; i++) B(S1, x + 17 + i * 11, G - 58, 6, 6, S2);
  // round towers
  for (const q of [0, 78]) {
    R(INK, x + q - 1, top - 1, 28, 67);
    stone(x + q, top, 26, 66, S1, S2, SM, q);
    R("#6c6286", x + q + 21, top, 5, 66);
    R(INK, x + q - 3, top - 5, 32, 7);
    R(S2, x + q - 2, top - 4, 30, 5);
    for (let j = 0; j < 18; j++) {
      const w = 30 - j * 1.65;
      R(INK, x + q + 13 - w / 2 - 1, top - 6 - j, w + 2, 1);
      R(j % 5 ? "#b23a52" : "#8a2a44", x + q + 13 - w / 2, top - 6 - j, w, 1);
      R("#e8445a", x + q + 13 - w / 2, top - 6 - j, w * 0.3, 1);
    }
    R(INK, x + q + 9, top + 14, 8, 12);
    R("#ffd23e", x + q + 10, top + 15, 6, 10);
    R("#ff8a2a", x + q + 10, top + 22, 6, 3);
    R(INK, x + q + 12, top + 15, 1, 10);
  }
  // gate rises as you get close
  const gx = x + 38,
    gw = 30;
  for (let y = 0; y < 40; y++) {
    const r = gw / 2 + 3,
      s = y < r ? Math.sqrt(r * r - (r - y) * (r - y)) : r;
    R(S2, gx + gw / 2 - s, G - 40 + y, s * 2, 1);
  }
  for (let y = 0; y < 36; y++) {
    const r = gw / 2,
      s = y < r ? Math.sqrt(r * r - (r - y) * (r - y)) : r;
    R("#2a1622", gx + gw / 2 - s, G - 36 + y, s * 2, 1);
  }
  R("#5a2c24", gx + 2, G - 7, gw - 4, 7);
  const up = Math.round(near * 22);
  for (let i = 0; i < 5; i++) R("#7d7296", gx + 3 + i * 6, G - 34, 2, Math.max(6, 34 - up));
  for (let j = 0; j < 4; j++) if (-30 + j * 9 < -up + 2) R("#7d7296", gx + 1, G - 30 + j * 9, gw - 2, 2);
  banner(x + 30, G - 46, "#b23a52", 22);
  banner(x + 65, G - 46, "#b23a52", 22);
};
const server = () => {
  const x = 326,
    y = G - 74;
  R(INK, x - 1, y - 1, 106, 75);
  stone(x, y, 104, 74, "#6f7f8a", "#8a9aa4", "#465560", 9);
  R(INK, x - 5, y - 8, 114, 9);
  R("#8a9aa4", x - 4, y - 7, 112, 7);
  for (let i = 0; i < 9; i++) B("#6f7f8a", x - 3 + i * 13, y - 13, 7, 6, "#a9b7be");
  R(INK, x + 7, y + 9, 90, 65);
  R("#2a1a2c", x + 8, y + 10, 88, 64);
  // racks of network gear either side of a console
  const rack = (X, s) => {
    B("#2b3140", X, G - 61, 25, 61, "#4d5870");
    R("#4d5870", X, G - 61, 2, 61);
    R("#1b1f2b", X + 23, G - 61, 2, 61);
    for (let i = 0; i < 9; i++) {
      const Y = G - 58 + i * 6,
        t = (i * 2 + s) % 4;
      R(INK, X + 3, Y, 19, 5);
      if (t === 0) {
        R("#5f6d88", X + 3, Y, 19, 4);
        for (let q = 0; q < 8; q++) {
          R(INK, X + 4 + q * 2, Y + 2, 1, 1);
          R(
            rnd(q + i * 9 + s + Math.floor(T * 5 + q * 0.7)) > 0.45 ? "#7dffb0" : "#2f8f6a",
            X + 4 + q * 2,
            Y + 1,
            1,
            1,
          );
        }
      } else if (t === 1) {
        R("#3d4860", X + 3, Y, 19, 4);
        for (let q = 0; q < 6; q++)
          R(
            ["#ff8a2a", "#5fc8ff", "#ffd23e", "#e8445a", "#5fe0b0", "#c9b3ff"][(q + i + s) % 6],
            X + 4 + q * 3,
            Y + 1,
            2,
            2,
          );
      } else if (t === 2) {
        R("#8a96ac", X + 3, Y, 19, 4);
        R("#3d4860", X + 5, Y + 1, 9, 2);
        R(Math.sin(T * 6 + i * 2 + s) > 0 ? "#5fc8ff" : "#2b5f8f", X + 17, Y + 1, 1, 2);
        R(Math.sin(T * 9 + i + s) > 0.2 ? "#ffd23e" : "#7a5a20", X + 19, Y + 1, 1, 2);
      } else {
        R("#5f6d88", X + 3, Y, 19, 4);
        for (let q = 0; q < 9; q++) R("#2b3140", X + 4 + q * 2, Y + 1, 1, 2);
      }
    }
    // patch cables looping between units
    ["#ff8a2a", "#5fc8ff", "#ffd23e", "#5fe0b0"].forEach((k, i) => {
      const x0 = X + 5 + i * 4,
        y0 = G - 50 + i * 3,
        h = 14 + ((i * 5 + s * 3) % 11);
      for (let q = 0; q <= h; q++) R(k, x0 + Math.sin((q / h) * 3.14) * (3 + (i % 2) * 2), y0 + q, 1, 1);
    });
  };
  rack(x + 10, 0);
  rack(x + 70, 1);
  // cable tray overhead, with light running along it
  R(INK, x + 34, y + 13, 37, 5);
  R("#7d7296", x + 35, y + 14, 35, 1);
  ["#ff8a2a", "#5fc8ff", "#5fe0b0"].forEach((k, i) => R(k, x + 35, y + 15 + i * 0.7, 35, 1));
  for (let i = 0; i < 3; i++) R("#ffffff", x + 35 + ((T * 26 + i * 12) % 35), y + 15, 2, 1);
  // the console types out the resume
  B("#5b5072", x + 48, G - 22, 10, 22, "#7d7296");
  B("#5b5072", x + 39, G - 20, 27, 4, "#8b82a3");
  B("#3d4860", x + 37, G - 46, 31, 24, "#8a96ac");
  R("#0f2a2c", x + 39, G - 44, 27, 20);
  const n = (T * 11) % 96;
  for (let r = 0; r < 6; r++) {
    const w = [14, 23, 19, 22, 12, 20][r],
      l = Math.max(0, Math.min(w, n - r * 13));
    R(r ? "#5fe0b0" : "#ffd23e", x + 41, G - 42 + r * 3, Math.floor(l), 1);
    if (l > 0 && l < w) R("#ffffff", x + 41 + l, G - 43 + r * 3, 1, 2);
  }
  for (let i = 0; i < 8; i++) R("#c3cddd", x + 41 + i * 3, G - 19, 2, 1);
  glow(2, x + 52, G - 34);
};
const forge = () => {
  const x = 520,
    y = G - 70;
  R(INK, x - 1, y - 1, 122, 71);
  stone(x, y, 120, 70, "#7d5a5e", "#96706e", "#4d3440", 21);
  R(INK, x - 6, y - 10, 132, 11);
  R("#5a3a30", x - 5, y - 9, 130, 9);
  for (let i = 0; i < 11; i++) R("#7a4a2c", x - 4 + i * 12, y - 9, 10, 3);
  B("#7d5a5e", x + 96, y - 26, 14, 17, "#96706e");
  for (let i = 0; i < 4; i++) {
    const q = (T * 0.4 + i / 4) % 1,
      s = (3 + q * 6) | 0;
    R(q < 0.5 ? "#6a5a80" : "#54466c", x + 100 + Math.sin(q * 6 + i) * 4, y - 28 - q * 26, s, s);
  }
  R(INK, x + 7, y + 13, 78, 57);
  R("#22141f", x + 8, y + 14, 76, 56);
  // furnace
  R(INK, x + 10, G - 32, 22, 32);
  R("#5b5072", x + 11, G - 31, 20, 31);
  R("#7d7296", x + 11, G - 31, 20, 2);
  R(INK, x + 14, G - 20, 14, 16);
  R("#8a2a1e", x + 15, G - 19, 12, 15);
  fire(x + 21, G - 5, 1.4);
  glow(3, x + 21, G - 12);
  // robot smith
  const sw = (T * 1.7) % 1,
    dn = sw > 0.55 && sw < 0.75,
    b = Math.sin(T * 4) > 0 ? 1 : 0,
    rx = x + 42,
    ry = G - 44 + b;
  R("#ffffff", rx + 7, ry - 6, 2, 6);
  R(b ? "#ff5b2e" : "#ffd23e", rx + 6, ry - 8, 4, 3);
  R(INK, rx - 1, ry - 1, 18, 13);
  R("#c3cfdc", rx, ry, 16, 11);
  R("#eef4fa", rx, ry, 16, 2);
  R(INK, rx + 2, ry + 3, 12, 6);
  R("#ffd23e", rx + 4, ry + 5, 3, 2);
  R("#ffd23e", rx + 9, ry + 5, 3, 2);
  R(INK, rx - 2, ry + 12, 20, 16);
  R("#96706e", rx - 1, ry + 13, 18, 14);
  R("#5a3a30", rx + 3, ry + 15, 10, 12);
  R("#c3cfdc", rx - 5, ry + 14, 3, 10);
  R(INK, rx + 1, ry + 28, 5, 16 - b);
  R(INK, rx + 10, ry + 28, 5, 16 - b);
  B("#5b5072", x + 66, G - 14, 16, 5, "#a39bb8");
  B("#5b5072", x + 70, G - 9, 8, 9);
  R("#ff8a2a", x + 69, G - 16, 9, 2);
  if (dn) {
    R("#c3cfdc", rx + 17, ry + 16, 7, 3);
    R("#8a5a34", rx + 22, ry + 17, 8, 2);
    B("#a39bb8", x + 70, G - 23, 8, 6, "#fff");
  } else {
    R("#c3cfdc", rx + 17, ry + 6, 3, 11);
    R("#8a5a34", rx + 18, ry - 7, 2, 14);
    B("#a39bb8", rx + 14, ry - 12, 10, 6, "#fff");
  }
  if (sw > 0.6 && sw < 0.95)
    for (let i = 0; i < 8; i++) {
      const u = (sw - 0.6) / 0.35;
      R(
        i % 2 ? "#ffd23e" : "#ff8a2a",
        x + 73 + Math.cos(i * 0.9) * u * 16,
        G - 17 - Math.abs(Math.sin(i * 1.7)) * u * 18 + u * u * 10,
        2,
        2,
      );
    }
  B("#5a3a30", x + 92, G - 38, 20, 38);
  for (let i = 0; i < 3; i++) R("#7a4a2c", x + 93 + i * 7, G - 37, 5, 37);
  R("#7d7296", x + 92, G - 30, 20, 3);
  R("#7d7296", x + 92, G - 12, 20, 3);
  R("#ffd23e", x + 106, G - 21, 3, 3);
};
const V = [8, 10, 12, 14, 15, 16, 16, 15, 13, 10, 8, 7, 8, 10, 12];
const printer = () => {
  const x = 862,
    y = G - 84;
  R(INK, x - 7, G - 12, 112, 12);
  stone(x - 6, G - 11, 110, 11, "#5f5480", "#766c90", "#3d3150", 4);
  for (let i = 0; i < 7; i++)
    R(Math.sin(T * 3 - i * 0.9) > 0.1 ? "#5fe0b0" : "#35705f", x + 2 + i * 14, G - 7, 5, 3);
  for (const q of [2, 84]) {
    R(INK, x + q - 1, y, 12, 73);
    stone(x + q, y + 1, 10, 72, "#766c90", "#8b82a3", "#4d4266", q);
  }
  R(INK, x - 6, y - 9, 108, 12);
  stone(x - 5, y - 8, 106, 10, "#766c90", "#8b82a3", "#4d4266", 8);
  for (const q of [-6, 92]) {
    R(INK, x + q, y - 17, 10, 9);
    R("#e9dcc0", x + q + 1, y - 16, 8, 6);
    R("#e9dcc0", x + q + 2, y - 10, 6, 2);
    R(INK, x + q + 2, y - 14, 2, 2);
    R(INK, x + q + 6, y - 14, 2, 2);
  }
  const n = ((T * 2.2) % (V.length + 5)) | 0;
  V.forEach((w, i) => {
    if (i > n) return;
    const q = G - 15 - i * 3;
    R(INK, x + 48 - w - 1, q - 1, w * 2 + 2, 4);
    R(i === n ? "#fff6d0" : i % 2 ? "#5fe0b0" : "#3fbf95", x + 48 - w, q, w * 2, 3);
  });
  const ny = G - 22 - Math.min(n, 14) * 3,
    nx = x + 44 + Math.sin(T * 8) * 10;
  for (const q of [24, 72])
    for (let i = y + 3; i < ny - 8; i += 4) R(i % 8 < 4 ? "#7d7296" : "#5b5072", x + q, i, 2, 3);
  R(INK, x + 12, ny - 8, 72, 5);
  R("#a39bb8", x + 13, ny - 7, 70, 3);
  R(INK, nx - 1, ny - 12, 11, 13);
  R("#e8445a", nx, ny - 11, 9, 9);
  R("#ffd23e", nx + 3, ny - 8, 3, 3);
  R(INK, nx + 3, ny + 1, 3, 3);
  glow(2, nx + 4, ny + 4);
};
// the arcade: letters for its sign, then the cabinets
const LETTER = {
  G: ["111", "100", "101", "101", "111"],
  A: ["111", "101", "111", "101", "101"],
  M: ["101", "111", "111", "101", "101"],
  E: ["111", "100", "110", "100", "111"],
  S: ["111", "100", "111", "001", "111"],
};
const cabinet = (x, k, hi, lo, i) => {
  const y = G - 46;
  R(INK, x - 1, y - 1, 24, 47);
  R(k, x, y, 22, 46);
  R(hi, x, y, 2, 46);
  R(lo, x + 20, y, 2, 46);
  // lit sign, screen, controls, coin door
  R("#fff3b0", x + 3, y + 2, 16, 5);
  for (let q = 0; q < 4; q++) R(lo, x + 4 + q * 4, y + 3, 2, 3);
  R(INK, x + 2, y + 9, 18, 16);
  R("#1c2a4a", x + 3, y + 10, 16, 14);
  const u = Math.floor(T * 5 + i * 3);
  if (i === 0) {
    // two fighters trading hits
    const a = u % 4 < 2 ? 0 : 1;
    R("#5b8149", x + 3, y + 21, 16, 3);
    R("#ffd23e", x + 5 + a, y + 16, 3, 5);
    R("#e8445a", x + 14 - a, y + 16, 3, 5);
    if (a) R("#ffffff", x + 10, y + 17, 2, 2);
  } else if (i === 1) {
    // a snake chasing its snack
    for (let q = 0; q < 5; q++) R("#5fe0b0", x + 4 + ((u + q) % 14), y + 16, 1, 2);
    R("#e8445a", x + 4 + ((u + 8) % 14), y + 16, 2, 2);
  } else {
    // falling stars over a small ship
    for (let q = 0; q < 5; q++) R("#8fe8ff", x + 4 + ((q * 5) % 14), y + 10 + ((u + q * 4) % 13), 1, 2);
    R("#ffd23e", x + 10 + Math.round(Math.sin(T * 2) * 4), y + 20, 3, 3);
  }
  R(INK, x - 2, y + 27, 26, 6);
  R(hi, x - 1, y + 28, 24, 4);
  R(INK, x + 4, y + 25, 1, 4);
  R("#e8445a", x + 3, y + 24, 3, 2);
  for (const q of [12, 16]) R(q === 12 ? "#ffd23e" : "#5fe0b0", x + q, y + 29, 2, 2);
  R(lo, x + 6, y + 36, 10, 7);
  R("#ffd23e", x + 10, y + 38, 2, 3);
};
const arcade = () => {
  const [x, w] = ZONE.games,
    y = G - 72;
  R(INK, x - 1, y - 1, w + 2, 73);
  stone(x, y, w, 72, "#5a4a78", "#6f5d90", "#33284a", 31);
  R(INK, x + 8, y + 17, w - 16, 55);
  R("#1b1228", x + 9, y + 18, w - 18, 54);
  for (let i = 0; i < 8; i++) R("#2a1c3d", x + 9 + (i % 2) * 5 + i * 10, y + 18, 5, 54);
  cabinet(x + 12, "#c23a4e", "#e8697a", "#7d1f36", 0);
  cabinet(x + 39, "#2f8f78", "#5fc4a8", "#1c5a4c", 1);
  cabinet(x + 66, "#3f63c8", "#7f9bea", "#26407f", 2);
  for (const q of [23, 50, 77]) glow(4, x + q, G - 28);
  // the sign
  B("#2a1622", x + 22, y - 12, 56, 22, "#54324a");
  for (let i = 0; i < 14; i++) {
    const on = (i + Math.floor(T * 5)) % 3;
    R(on ? "#ffd23e" : "#8a4f10", x + 23 + i * 4, y - 11, 2, 1);
    R(on ? "#ffd23e" : "#8a4f10", x + 23 + i * 4, y + 8, 2, 1);
  }
  [..."GAMES"].forEach((l, i) =>
    LETTER[l].forEach((row, j) =>
      [...row].forEach((q, n) => q === "1" && R("#ffe48a", x + 31 + i * 8 + n * 2, y - 6 + j * 2, 2, 2)),
    ),
  );
  glow(1, x + w / 2, y);
};
const drawBlock = (b, k) => {
  const u = T - b.t,
    dy = u < 0.22 ? -Math.sin((u / 0.22) * 3.14) * 7 : Math.sin(T * 2 + b.x) * 0.8,
    x = b.x - BW / 2,
    y = Math.round(G - b.b - BH + dy);
  b.dy = y;
  for (const q of [6, BW - 8])
    for (let i = 0; i < y; i += 5) R(i % 10 ? "#7d7296" : "#5b5072", x + q, i, 2, 4);
  glow(1, b.x, y + 10);
  R(INK, x - 1, y - 1, BW + 2, BH + 2);
  R(b.on ? "#ffe48a" : "#ffd23e", x, y, BW, BH);
  R("#fff3b0", x, y, BW, 2);
  R("#fff3b0", x, y, 2, BH);
  R("#c67d14", x, y + BH - 2, BW, 2);
  R("#c67d14", x + BW - 2, y, 2, BH);
  for (const q of [3, BW - 5]) R("#8a4f10", x + q, y + 3, 2, 2);
  const X = b.x,
    Y = y + (k === "projects" ? 3 : 6),
    D = "#2a1622",
    E = b.on ? "#ffe48a" : "#ffd23e";
  if (k === "about") {
    R(D, X - 3, Y - 1, 6, 1);
    R(D, X - 4, Y, 8, 6);
    R(D, X - 3, Y + 6, 6, 1);
    R(D, X - 6, Y + 9, 12, 1);
    R(D, X - 7, Y + 10, 14, 5);
  } else if (k === "resume") {
    R(D, X - 6, Y - 1, 12, 16);
    for (let i = 0; i < 4; i++) R(E, X - 4, Y + 2 + i * 3, i === 3 ? 4 : 8, 1);
    R(E, X + 4, Y - 1, 2, 2);
  } else if (k === "projects") {
    R(D, X - 1, Y, 3, 15);
    R(D, X - 7, Y + 6, 15, 3);
    R(D, X - 5, Y + 2, 11, 11);
    R(E, X - 1, Y + 6, 3, 3);
  } else if (k === "games") {
    R(D, X - 6, Y + 2, 12, 9);
    R(D, X - 8, Y + 4, 16, 8);
    R(D, X - 9, Y + 8, 5, 6);
    R(D, X + 4, Y + 8, 5, 6);
    R(E, X - 6, Y + 6, 5, 1);
    R(E, X - 4, Y + 4, 1, 5);
    R(E, X + 2, Y + 7, 2, 2);
    R(E, X + 5, Y + 4, 2, 2);
  } else {
    for (let i = 0; i < 4; i++) {
      R(D, X - 1 - i * 2, Y - 1 + i, 2 + i * 4, 1);
    }
    R(D, X - 7, Y + 3, 14, 8);
    for (let i = 0; i < 4; i++) R(D, X - 7 + i * 2, Y + 11 + i, 14 - i * 4, 1);
    for (let i = 0; i < 3; i++) {
      R(E, X - 6 + i * 2, Y + 4 + i, 2, 1);
      R(E, X + 4 - i * 2, Y + 4 + i, 2, 1);
    }
    R(E, X - 1, Y + 7, 2, 6);
  }
};
const pile = (m) => {
  const D = T - m.dead,
    Rz = m.cap ? REK : RE,
    h = m.cap ? 18 : 16,
    key = (m.cap ? "cap" : "sk") + "0" + (m.f < 0),
    rows = [...(m.cap ? CAP : []), ...SK, ...SL[0]];
  // p runs from 0, a heap, to 1, standing
  const p = D < 0.45 ? 1 - D / 0.45 : D > Rz - 0.8 ? Math.min(1, (D - Rz + 0.8) / 0.75) : 0;
  if (p <= 0) {
    const j = D > Rz - 1.9 ? Math.round(Math.sin(T * 45)) * 1 : 0;
    R("#150f1f88", m.x - 9, G, 18, 1);
    spr("pile", PILE, m.x - 8 + j, G - 7, m.f < 0, SC);
    if (m.cap) {
      R(INK, m.x - 5 + j, G - 12, 11, 6);
      R("#ffd23e", m.x - 4 + j, G - 9, 9, 2);
      for (const q of [-4, 0, 4]) R("#ffd23e", m.x + q + j, G - 11, 1, 2);
    }
    if (D > Rz - 1.9) {
      R("#ff5a3e", m.x - 1 * (m.f > 0 ? 1 : -1) + j, G - 5, 2, 1);
      glow(1, m.x, G - 4);
    }
    return;
  }
  if (!bank[key]) {
    c.globalAlpha = 0;
    spr(key.replace(/true|false/, ""), rows, 0, 0, m.f < 0, m.cap ? CC : SC);
    c.globalAlpha = 1;
  }
  const o = bank[key];
  if (!o) return;
  for (let r = 0; r < o.height; r += 2) {
    const q = Math.max(0, Math.min(1, p * 1.7 - (1 - r / o.height) * 0.7)),
      e = q * q * (3 - 2 * q),
      y0 = G - 3 - rnd(r + 3) * 5,
      x0 = (rnd(r + 9) - 0.5) * 18;
    c.drawImage(
      o,
      0,
      r,
      o.width,
      2,
      Math.round(m.x - 7 + x0 * (1 - e)),
      Math.round(y0 + (G - h - 1 + r - y0) * e),
      o.width,
      2,
    );
  }
};
const RE = 14,
  REK = 40;
const draw = () => {
  c.setTransform(1, 0, 0, 1, 0, 0);
  ["#1b1a38", "#252a4c", "#30405f", "#3f5a70", "#54757c"].forEach((k, i, a) => {
    const h = Math.ceil(G / a.length);
    R(k, 0, i * h, W, h + 1);
    if (i) for (let x = i % 2; x < W; x += 2) R(k, x, i * h - 1, 1, 1);
  });
  {
    const x = W * 0.6 - cam * 0.05,
      y = G - 84;
    for (let j = -19; j < 19; j++) {
      const w = Math.sqrt(361 - j * j) | 0;
      R("#f4efcf", x - w, y + j, w * 2, 1);
    }
    R("#d8cfa4", x - 8, y - 6, 6, 5);
    R("#d8cfa4", x + 3, y + 4, 8, 5);
    R("#d8cfa4", x + 2, y - 11, 4, 3);
  }
  {
    const o = -(cam * 0.16) % 120;
    for (let i = -1; i < W / 120 + 1; i++) {
      const x = o + i * 120;
      for (const [a, w, h] of [
        [4, 16, 52],
        [26, 10, 70],
        [40, 26, 40],
        [78, 14, 62],
        [96, 18, 46],
      ]) {
        R("#22304a", x + a, G - h, w, h);
        for (let q = 0; q < w; q += 5) R("#22304a", x + a + q, G - h - 3, 3, 3);
        R("#ffc25a", x + a + w / 2 - 1, G - h + 9, 2, 3);
      }
    }
  }
  {
    const o = -Math.round(cam * 0.4) % 150;
    for (let x = o; x < W; x += 150) c.drawImage(wall, x, 0);
  }
  const o = -Math.round(cam);
  // floor
  R("#241a30", 0, G, W, H - G);
  c.setTransform(1, 0, 0, 1, o, 0);
  for (let j = 0; j * 9 < H - G; j++)
    for (let i = 0; i < WW / 20 + 1; i++) {
      const x = i * 20 - (j % 2) * 10,
        q = rnd(i * 3 + j * 57);
      if (x + 20 < cam || x > cam + W) continue;
      R(j ? (q > 0.6 ? "#4d4266" : "#443a5a") : q > 0.6 ? "#766c90" : "#6a5f84", x, G + j * 9, 19, 8);
      if (!j) R("#a39bb8", x, G, 19, 1);
      if (q > 0.85) R("#352b48", x + 6, G + j * 9 + 3, 6, 2);
    }
  for (let i = 0; i < 152; i++) {
    const x = i * 8.1 + rnd(i) * 5;
    if (rnd(i + 9) > 0.55) R(i % 2 ? "#5b8149" : "#3f5f3a", x, G - 1, 4 + rnd(i) * 5, 2 + rnd(i + 4) * 4);
  }
  // lava pit
  {
    const [a, b] = LAVA;
    R(INK, a - 1, G - 1, b - a + 2, H - G + 1);
    R("#c8351a", a, G + 5, b - a, H - G);
    for (let x = a; x < b; x += 2) {
      const y = Math.round(Math.sin(x * 0.3 + T * 2.2) * 1.6);
      R("#ff8a2a", x, G + 5 + y, 2, 4);
      R("#ffd23e", x, G + 4 + y, 2, 1);
    }
    for (let i = 0; i < 4; i++) {
      const q = (T * 0.5 + i * 0.27) % 1;
      R("#ffb04a", a + 6 + i * 12, G + 4 - q * 34, 2, 2);
    }
    glow(3, a + 14, G + 2);
    glow(3, b - 14, G + 2);
  }
  for (const [x, l, w] of [
    [128, 34, 0],
    [236, 52, 0],
    [420, 50, 1],
    [506, 30, 0],
    [784, 44, 1],
    [986, 44, 0],
    [1034, 50, 1],
  ])
    chain(x, l, w);
  pillar(3, 46);
  gargoyle(236);
  crystals(512, 0);
  barrels(652);
  armor(724);
  armor(750);
  armor(301);
  candles(806);
  gargoyle(981);
  crystals(1009, 1);
  rack(1037);
  crystals(1078, 0);
  pillar(1220, 46);
  torch(131, 46);
  torch(318, 40);
  torch(703, 46);
  torch(846, 40);
  torch(1007, 58);
  castle();
  server();
  forge();
  printer();
  arcade();
  skull(255);
  skull(424);
  skull(832);
  // floating platforms
  for (const [x, w, h] of PLAT) {
    const y = G - h;
    for (const q of [4, w - 6])
      for (let i = 0; i < y; i += 5) if (i > y - 26) R(i % 10 ? "#7d7296" : "#5b5072", x + q, i, 2, 4);
    R(INK, x - 1, y - 1, w + 2, 10);
    stone(x, y, w, 8, "#8b82a3", "#a39bb8", "#5b5072", x);
    R("#5b8149", x, y, w, 2);
    for (let i = 0; i < w / 6; i++) R("#5b8149", x + i * 6 + 1, y + 2, 2, 1 + rnd(i + x) * 4);
    for (let i = 0; i < 3; i++) R("#5b5072", x + w * 0.2 + i * w * 0.27, y + 9, 5 - i, 3 - (i % 2));
  }
  for (const k in BL) drawBlock(BL[k], k);
  coins = coins.filter((k) => {
    const u = T - k.t;
    if (u > 0.75) return 0;
    const w = (Math.abs(Math.cos(u * 16)) * 10) | 0,
      y = G - k.b - BH - 10 - Math.sin(Math.min(1, u / 0.55) * 1.9) * 22;
    R(INK, k.x - w / 2 - 1, y - 1, w + 2, 14);
    R("#ffd23e", k.x - w / 2, y, Math.max(1, w), 12);
    if (w > 5) R("#fff3b0", k.x - w / 2 + 2, y + 2, 2, 8);
    glow(1, k.x, y + 6);
    return 1;
  });
  bits = bits.filter((p) => {
    const u = T - p.t;
    if (u > 0.8) return 0;
    R(p.k, p.x + p.vx * u, G + p.y + p.vy * u + 190 * u * u, 3, 3);
    return 1;
  });
  for (const g of GATE) {
    const u = g.t === null ? 0 : Math.min(1, (T - g.t) / 0.8),
      l = Math.round(G * (1 - u * u));
    if (l > 4) {
      for (const q of [-5, -1, 3]) {
        R(INK, g.x + q - 1, 0, 4, l);
        R("#7d7296", g.x + q, 0, 2, l - 2);
        R("#a39bb8", g.x + q, l - 5, 2, 3);
      }
      for (let y = l - 12; y > 0; y -= 16) {
        R(INK, g.x - 7, y - 1, 14, 4);
        R("#5b5072", g.x - 6, y, 12, 2);
      }
      if (!u) {
        const y = G - 46;
        R(INK, g.x - 7, y - 1, 14, 13);
        R("#efe6cc", g.x - 6, y, 12, 8);
        R("#efe6cc", g.x - 4, y + 8, 8, 3);
        R("#e8445a", g.x - 4, y + 3, 3, 3);
        R("#e8445a", g.x + 1, y + 3, 3, 3);
        glow(1, g.x, y + 4);
      }
    }
    B("#6a5f84", g.x - 9, G - 3, 18, 4, "#a39bb8");
  }
  for (const m of MOBS) {
    if (!m.alive) {
      pile(m);
      continue;
    }
    const h = m.cap ? 18 : 16,
      run = Math.abs(m.vx) > 3,
      f = run ? 1 + (Math.floor(m.x / 5) & 1) : 0,
      y = G - h,
      d = m.f < 0 ? -1 : 1,
      q = T - m.at,
      w = T - m.hurt < 0.14;
    R("#150f1f88", m.x - 6, G, 12, 1);
    if (m.cap) {
      R(INK, m.x - 7 * d - 3, y + 9, 7, 10);
      R("#b23a52", m.x - 7 * d - 2, y + 10, 5, 8);
    }
    const A = q < 0.5 ? -2.3 : q < 0.62 ? -2.3 + ((q - 0.5) / 0.12) * 2.8 : -1.1;
    if (q < 0.5 && q > 0.12 && Math.floor(T * 12) % 2) R("#ffd23e", m.x - 1, y - 9, 3, 5);
    const cc =
      T < m.ice
        ? { w: "#d6f7ff", g: "#7fcff0", o: "#2b5f8f", y: "#fff" }
        : w
          ? { w: "#fff", g: "#fff", o: "#e8445a", y: "#fff" }
          : m.cap
            ? CC
            : SC;
    spr(
      (T < m.ice ? "i" : w ? "w" : "") + (m.cap ? "cap" : "sk") + f,
      [...(m.cap ? CAP : []), ...SK, ...SL[f]],
      m.x - 6,
      y,
      d < 0,
      cc,
    );
    blade(m.x + 4 * d, G - 7, A, m.cap ? 12 : 9, d, m.cap ? "#c3cfdc" : "#a89a86", "#d8c9a0");
    if (T < m.ice) {
      for (const [u, v] of [
        [-7, -3],
        [6, -7],
        [-4, -13],
        [4, -1],
      ])
        B("#b5f3ff", m.x + u, G + v, 3, 3, "#fff");
      glow(4, m.x, G - 8);
    }
    if (m.burn) {
      fire(m.x - 3, G - 5, 0.8);
      fire(m.x + 4, G - 10, 0.8);
      glow(1, m.x, G - 9);
    }
    if (m.hp < m.max)
      for (let i = 0; i < m.max; i++) {
        R(INK, m.x - m.max * 2.5 + i * 5 - 1, y - 6, 6, 4);
        R(i < m.hp ? "#e8445a" : "#4d4266", m.x - m.max * 2.5 + i * 5, y - 5, 4, 2);
      }
  }
  for (const o of orbs) {
    const u = T - o.t,
      y = G - 15 + Math.sin(T * 3 + o.x) * 2 - (u < 0.5 ? Math.sin((u / 0.5) * 3.14) * 16 : 0),
      K = EN[o.k];
    glow(o.k === "ice" ? 4 : 0, o.x, y);
    R(INK, o.x - 6, y - 6, 13, 13);
    R(K.arc[2], o.x - 5, y - 5, 11, 11);
    R(K.arc[1], o.x - 3, y - 4, 7, 8);
    if (o.k === "fire") fire(o.x + 0.5, y + 3, 1.1);
    else {
      R("#fff", o.x, y - 5, 1, 11);
      R("#fff", o.x - 5, y, 11, 1);
      for (const q of [-3, 3]) for (const w of [-3, 3]) R("#fff", o.x + q, y + w, 1, 1);
    }
  }
  for (const o of shots) {
    const K = EN[o.k],
      u = (T - o.t) / 0.42;
    glow(o.k === "ice" ? 4 : 0, o.x, G + o.y);
    for (let i = 0; i < 5; i++)
      R(
        K.arc[Math.min(2, i >> 1)],
        o.x - o.d * i * 3 - 2,
        G + o.y - 3 + i * 0.6 + Math.sin(T * 30 + i) * 1,
        5 - i * 0.8,
        6 - i,
      );
  }
  // the knight
  {
    const run = Math.abs(P.vx) > 5,
      f = !P.g ? 3 : run ? 1 + ((P.step % 2) | 0) : 0,
      y = G - 16 + P.y + (run && P.g && f === 2 ? -1 : 0),
      d = P.f ? -1 : 1,
      q = T - P.sw,
      E = EN[P.en || ""];
    glow(P.en === "ice" ? 4 : 1, P.x + d * 9, y + 4);
    if (P.g) R("#150f1f88", P.x - 6, G + P.y, 12, 1);
    if (T - P.inv > 1.1 || Math.floor(T * 14) % 2) {
      const hot = T - P.hot < 0.5 && Math.floor(T * 16) % 2;
      R(INK, P.x - 7 * d - 3, y + 7, 6, 8);
      R("#b23a52", P.x - 7 * d - 2, y + 8, 4, 6);
      R("#ffd23e", P.x - 7 * d - 1, y + 10, 2, 2);
      if (q < 0.24) {
        const p = Math.min(1, q / 0.13),
          A = -2.4 + p * 3;
        if (p > 0.1)
          for (let i = 0; i < 16; i++) {
            const g = A - i * 0.13;
            if (g < -2.4) break;
            for (let r = 11; r < 18; r += 2)
              R(
                E.arc[i < 4 ? 0 : i < 9 ? 1 : 2],
                P.x + 3 * d + Math.cos(g) * d * r,
                y + 9 + Math.sin(g) * r,
                2,
                2,
              );
          }
        spr(
          (hot ? "h" : "") + "kn" + (P.en || "") + f,
          [...HERO, ...LEG[f]],
          P.x - 7,
          y - 1,
          P.f,
          hot ? { ...COL, S: "#ffb04a", s: "#ff8a2a" } : { ...COL, e: E.e },
        );
        blade(P.x + 4 * d, y + 9, A, P.en ? 17 : 14, d, E.b, E.t);
      } else {
        spr(
          (hot ? "h" : "") + "kn" + (P.en || "") + f,
          [...HERO, ...LEG[f]],
          P.x - 7,
          y - 1,
          P.f,
          hot ? { ...COL, S: "#ffb04a", s: "#ff8a2a" } : { ...COL, e: E.e },
        );
        blade(P.x + 7 * d, y + 11, -1.0, P.en ? 14 : 12, d, E.b, E.t);
        if (P.en)
          for (let i = 0; i < 3; i++) {
            const u = (T * 1.6 + i / 3) % 1;
            R(
              E.arc[i],
              P.x + d * (8 + i * 2) + Math.sin(T * 7 + i * 2) * 2,
              y + 4 - i * 3 - (P.en === "fire" ? u * 9 : -u * 7),
              u < 0.6 ? 2 : 1,
              u < 0.6 ? 2 : 1,
            );
          }
      }
    }
    if (T - P.inv < 2.4 && T > P.inv) for (let i = 0; i < 3; i++) heart(P.x - 14 + i * 10, y - 12, i < P.hp);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
};
// where the self-playing hero jumps on its way right, then left
const JR = [125, 160, 182, 243, 285, 446, 487, 632, 670, 778, 812, 1042, 1076],
  JL = [506, 467];
const boom = (m) => {
  const first = !m.beat;
  m.alive = 0;
  m.dead = T;
  m.beat = 1;
  m.ice = -9;
  m.burn = null;
  for (let i = 0; i < 8; i++)
    bits.push({
      x: m.x + (rnd(i + T) - 0.5) * 12,
      y: -3 - rnd(i + T + 4) * 14,
      vx: (rnd(i + T + 8) - 0.5) * 90,
      vy: -30 - rnd(i + T + 2) * 70,
      t: T,
      k: i % 3 ? "#efe6cc" : "#b9ab8c",
    });
  if (P.hp < 3) P.hp++;
  const g = GATE.find((g) => g.s === m.s);
  P.lock = T;
  if (m.cap) {
    const x = Math.max(672, Math.min(738, m.x)),
      k = drops++ % 2 ? ["ice", "fire"] : ["fire", "ice"];
    orbs = [
      { x: x - 20, k: k[0], t: T },
      { x: x + 20, k: k[1], t: T },
    ];
    talk("The king dropped fire and ice. Walk into one to enchant your sword.");
    P.lock = T + 3;
  }
  if (!left(m.s) && g.t === null) {
    g.t = T;
    if (!m.cap) talk("The gate is open.");
    if (auto) ret = [118, null, 624][m.s];
  } else if (!auto && !m.cap && g.t === null && first)
    talk(left(m.s) === 1 ? "One more skeleton to go." : left(m.s) + " skeletons to go.");
};
const hurt = (m, dr) => {
  const cold = T < m.ice;
  m.hp -= cold ? 2 : 1;
  m.hurt = T;
  m.at = -9;
  m.cd = T + 0.45;
  m.kv = dr * (m.cap ? 50 : 95);
  if (cold) m.ice = -9;
  else if (P.en === "ice") m.ice = T + 2.4;
  if (P.en === "fire") m.burn = T + 0.7;
  for (let i = 0; i < 5; i++)
    bits.push({
      x: m.x,
      y: -10,
      vx: dr * (30 + i * 18),
      vy: -30 - i * 12,
      t: T - 0.3,
      k: EN[P.en || ""].arc[i % 3],
    });
  if (m.hp <= 0) boom(m);
};
const hitBy = (m) => {
  const q = T - P.sw,
    dr = P.f ? -1 : 1,
    g = P.x - m.x;
  if (q > 0.03 && q < 0.2 && !P.cut.has(m) && P.y > -22 && g * dr < 5 && Math.abs(g) < (P.en ? 30 : 27)) {
    P.cut.add(m);
    hurt(m, dr);
    return 1;
  }
  return 0;
};
const fight = (d) => {
  const q = T - P.sw,
    dr = P.f ? -1 : 1;
  for (const o of shots) o.x += o.d * 175 * d;
  shots = shots.filter((o) => {
    for (const m of MOBS)
      if (m.alive && !o.cut.has(m) && Math.abs(m.x - o.x) < 9 && o.y > -26) {
        o.cut.add(m);
        hurt(m, o.d);
        return 0;
      }
    return T - o.t < 0.42 && !GATE.some((g) => shut(g) && Math.abs(g.x - o.x) < 4);
  });
  for (const o of orbs)
    if (T - o.t > 0.55 && Math.abs(o.x - P.x) < 10 && P.y > -32) {
      P.en = o.k;
      orbs = [];
      P.lock = T + 2.5;
      for (let i = 0; i < 16; i++)
        bits.push({
          x: P.x,
          y: P.y - 8,
          vx: Math.cos(i * 0.39) * 70,
          vy: Math.sin(i * 0.39) * 70 - 40,
          t: T,
          k: EN[o.k].arc[i % 3],
        });
      talk(
        o.k === "fire"
          ? "Fire sword! Swings throw flames, and hits keep burning."
          : "Ice sword! Swings throw frost. Hit a frozen skeleton for double damage.",
      );
      break;
    }
  for (const m of MOBS) {
    if (!m.alive) {
      const z = m.cap ? REK : RE;
      if (T - m.dead >= z - 0.85 && T - m.dead < z - 0.8 && Math.abs(P.x - m.x) < 20 && P.y > -20)
        m.dead = T - z + 0.9;
      if (T - m.dead >= z) Object.assign(m, { alive: 1, hp: m.max, cd: T + 0.5, at: -9, hurt: -9, vx: 0 });
      continue;
    }
    if (m.burn && T > m.burn) {
      m.burn = null;
      m.hp--;
      m.hurt = T;
      m.kv = 0;
      if (m.hp <= 0) {
        boom(m);
        continue;
      }
    }
    if (T < m.ice && T - m.hurt > 0.18) {
      m.vx = 0;
      m.at = -9;
      m.cd = T + 0.4;
      if (P.y > -15 && Math.abs(P.x - m.x) < 11) P.x = m.x + (P.x >= m.x ? 11 : -11);
      hitBy(m);
      continue;
    }
    const g = P.x - m.x,
      n = Math.abs(g),
      lvl = P.y > -15;
    if (hitBy(m) && !m.alive) continue;
    let v = 0;
    const see = n < 72 && lvl && P.x > m.a - 24 && P.x < m.b + 24;
    if (T - m.hurt < 0.18) v = m.kv;
    else if (T - m.at < 0.75) {
      const u = T - m.at;
      if (u >= 0.5 && u < 0.62 && !m.hitd && n < (m.cap ? 25 : 21) && lvl && (P.x - m.x) * m.f > -3) {
        m.hitd = 1;
        if (T - P.inv > 1.1 && !auto) {
          P.hp--;
          P.inv = T;
          P.kb = T;
          P.kv = m.f * 150;
          P.vy = -90;
          P.g = 0;
          if (P.hp <= 0) {
            P.hp = 3;
            P.x = [24, 214, 520][m.s];
            P.y = 0;
            P.vy = 0;
            P.kb = -9;
            talk("You fell. Back on your feet, full hearts.");
            P.lock = T;
            for (const o of MOBS) if (o.alive) o.hp = o.max;
          }
        }
      }
    } else if (see) {
      m.f = g > 0 ? 1 : -1;
      if (n < 18 && T > m.cd) {
        m.at = T;
        m.hitd = 0;
        m.cd = T + (m.cap ? 1.15 : 1.5);
      } else if (n > 16) v = m.f * (m.cap ? 34 : 27);
    } else {
      if (m.x <= m.a + 1) m.f = 1;
      if (m.x >= m.b - 1) m.f = -1;
      v = m.f * 13;
    }
    m.vx = v;
    m.x = Math.max(m.a, Math.min(m.b, m.x + v * d));
    if (lvl && Math.abs(P.x - m.x) < 11 && T - P.inv > 0.4) {
      P.x = m.x + (g >= 0 ? 1 : -1) * 11;
    }
  }
};
const step = (d) => {
  let ax = (keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0);
  if (auto) {
    ax = T < 1.6 ? 0 : dir;
    if (P.x > WW - 40 && dir > 0) dir = -1;
    if (P.x < 118 && dir < 0) {
      dir = 1;
      reset();
    }
    const foe =
      (P.x < 440 || P.x > 514) &&
      (P.x < 203 || P.x > 300) &&
      MOBS.filter((m) => m.alive && m.s === stage() && Math.abs(m.x - P.x) < 95).sort(
        (a, b) => Math.abs(a.x - P.x) - Math.abs(b.x - P.x),
      )[0];
    if (orbs.length && T - orbs[0].t < 9) {
      const o = orbs.reduce((a, b) => (Math.abs(a.x - P.x) < Math.abs(b.x - P.x) ? a : b));
      ax = Math.abs(o.x - P.x) < 3 ? 0 : Math.sign(o.x - P.x);
    } else if (ret !== null) {
      ax = -1;
      if (P.x <= ret || P.x < 20) ret = null;
    } else if (foe && T > 1.6) {
      const g = foe.x - P.x;
      P.f = g < 0;
      ax = Math.abs(g) < 21 && P.y > -12 ? 0 : Math.sign(g);
      if (!ax && T - P.sw > 0.55) swing();
    } else if (P.g && ax && (dir > 0 ? JR : JL).some((x) => Math.abs(P.x - x) < 1.1)) leap();
  } else if (goal !== null) {
    ax = Math.abs(goal - P.x) < 3 ? 0 : Math.sign(goal - P.x);
    if (!ax) goal = null;
  }
  if (P.g) P.off = T;
  if (P.g) P.air = 1;
  if (T - P.want < 0.13) {
    if (T - P.off < 0.1 && P.vy >= 0) leap();
    else if (P.air && !P.g) {
      P.air = 0;
      P.want = -9;
      P.vy = -190;
      for (let i = 0; i < 9; i++)
        bits.push({
          x: P.x + (i - 4) * 2,
          y: P.y,
          vx: (i - 4) * 14,
          vy: 20 - Math.abs(i - 4) * 8,
          t: T - 0.25,
          k: i % 2 ? "#ffffff" : "#cfe9ff",
        });
    }
  }
  P.vx += (ax * (auto ? 60 : 82) - P.vx) * Math.min(1, d * 14);
  if (ax && T - P.sw > 0.2) P.f = ax < 0;
  const px0 = P.x;
  if (T - P.kb < 0.22) P.vx = P.kv;
  P.x = Math.max(10, Math.min(WW - 12, P.x + P.vx * d));
  for (const g of GATE)
    if (shut(g) && (px0 - g.x) * (P.x - g.x) <= 100 && Math.abs(P.x - g.x) < 13) {
      P.x = g.x + (px0 < g.x ? -13 : 13);
      if (!auto && ax)
        (talk(
          left(g.s) > 1
            ? "Locked. " + left(g.s) + " skeletons still guard this gate."
            : "Locked. One skeleton still guards this gate.",
        ),
          (P.lock = T));
    }
  fight(d);
  P.step += Math.abs(P.vx) * d * 0.13;
  const o = P.y,
    head = o - 16;
  P.vy += 560 * d;
  P.y += P.vy * d;
  P.g = 0;
  if (P.y < 20 - G) {
    P.y = 20 - G;
    P.vy = Math.max(0, P.vy);
  }
  if (P.vy >= 0) {
    for (const [x, w, h] of LAND)
      if (P.x > x - 5 && P.x < x + w + 5 && o <= -h + 0.01 && P.y >= -h) {
        P.y = -h;
        P.vy = 0;
        P.g = 1;
      }
    const pit = P.x > LAVA[0] + 3 && P.x < LAVA[1] - 3;
    if (!P.g && P.y >= (pit ? 5 : 0)) {
      if (pit) {
        P.vy = -255;
        P.hot = T;
        talk("Hot! Use the floating stone to cross.");
      } else {
        P.y = 0;
        P.vy = 0;
        P.g = 1;
      }
    }
  } else
    for (const k in BL) {
      const b = BL[k];
      if (Math.abs(P.x - b.x) < BW / 2 + 4 && head >= -b.b - 0.01 && P.y - 16 < -b.b) {
        P.y = 16 - b.b;
        P.vy = 40;
        if (T - b.t > 0.4) hit(k, !auto);
      }
    }
};
let last = 0,
  acc = 0,
  vis = true;
new IntersectionObserver((e) => {
  vis = e[0].isIntersecting;
  if (!vis) {
    for (const q in keys) delete keys[q];
    if (!state && !auto) set(2);
  }
}).observe(hero);
const HINT = {
  about: "The castle. Beat the skeleton, or jump into the block.",
  resume: "The server room. Climb the stones to reach my resume.",
  projects: "The forge. Side projects get hammered out here.",
  models: "The printer. Hit the block to see 3D models.",
  games: "The arcade. Hit the block to see my games.",
};
const frame = (ms) => {
  requestAnimationFrame(frame);
  const d = Math.min(0.05, (ms - last) / 1000);
  last = ms;
  if (!vis) return;
  if (state === 3 && scrollY < 8) {
    set(0);
    lastIn = T;
    P.inv = T;
    talk("Back in the dungeon. Keep going.");
    P.lock = T;
  }
  if (state < 2) acc += d;
  while (acc >= 1 / 120) {
    acc -= 1 / 120;
    if (!still || !auto) T += 1 / 120;
    if (!state) step(1 / 120);
  }
  if (!state && !auto && !still && !going && T - lastIn > 25) {
    auto = true;
  }
  if (Object.keys(keys).length) lastIn = T;
  const n = near();
  if (
    !state &&
    n &&
    T - (P.lock ?? -9) > 2.2 &&
    T - Math.max(...Object.values(BL).map((b) => b.t)) > 1.2 &&
    T - P.hot > 1.5
  )
    talk(HINT[n]);
  const to = Math.max(0, Math.min(WW - W, P.x - W * (W < 200 ? 0.5 : 0.42)));
  cam += (to - cam) * Math.min(1, d * 4);
  draw();
  for (const k in tags)
    tags[k].style.transform = `translate(${(BL[k].x - BW / 2 - Math.round(cam)) * px}px,${BL[k].dy * px}px)`;
};
requestAnimationFrame(frame);
