// Original 8-bit tunes, played live like an old console: two square waves, a
// triangle bass and noise drums. Nothing here is a recording.
//
// Each tune is a list of bars: a chord, then 8 eighth notes for the melody.
//   C5 = play a note   - = keep holding it   . = silence   C5/E5 = two quick notes
// Bass, backing and drums are worked out from the chord and the tune's settings.
export const TUNES = {
  menu: {
    bpm: 116, drums: 'light',
    bars: `
      C   E5 .  G5 .  C5 -  .  E5
      Am  A5 -  G5 E5 .  C5 .  .
      F   F5 .  A5 .  F5 -  .  C5
      G   D5 -  E5 D5 .  B4 .  .
      C   E5 .  G5 .  C6 -  .  G5
      Am  A5 -  G5 E5 .  C5 D5 .
      Dm  F5 -  E5 D5 .  A4 D5 .
      G   G5 -  -  -  .  .  .  .
      F   A5 -  F5 .  C5 -  F5 .
      G   G5 -  D5 .  B4 -  D5 .
      Em  G5 -  E5 .  B4 -  E5 .
      Am  A5 -  E5 .  C5 -  .  .
      F   F5 .  F5 .  A5 -  F5 .
      G   G5 .  G5 .  B5 -  G5 .
      C   C6 -  G5 .  E5 -  G5 .
      C   C5 -  -  -  .  .  .  .`,
  },
  hall: {
    bpm: 156, drums: 'drive',
    bars: `
      Dm  D5 -  .  A4 D5 E5 F5 -
      Bb  F5 -  E5 D5 -  Bb4 D5 -
      C   E5 -  .  C5 E5 F5 G5 -
      Dm  F5 E5 D5 -  A4 -  .  A4
      Dm  D5 -  .  A4 D5 E5 F5 -
      Bb  Bb5 - A5 F5 -  D5 F5 -
      C   G5 -  .  E5 G5 A5 Bb5 -
      A   A5 -  -  -  C#5/E5 A5 - .
      F   C5 -  F5 -  A5 -  G5 F5
      C   G5 -  -  E5 C5 -  .  C5
      Gm  D5 -  G5 -  Bb5 - A5 G5
      Dm  A5 -  -  F5 D5 -  .  D5
      Bb  Bb5 - A5 G5 F5 -  D5 -
      C   G5 -  F5 E5 C5 -  E5 -
      A   A5 -  -  -  G5 -  E5 -
      A   C#5 - E5 -  A5 -  -  .`,
  },
  bridge: {
    bpm: 146, drums: 'drive',
    bars: `
      Em  B4 -  E5 -  G5 F#5 E5 -
      C   G5 -  -  E5 C5 -  .  E5
      D   F#5 - A5 -  F#5 E5 D5 -
      Bm  D5 -  -  B4 F#4 - .  .
      Em  B4 -  E5 -  G5 F#5 G5 -
      C   C6 -  B5 G5 E5 -  .  G5
      Am  A5 -  G5 E5 C5 -  E5 -
      B   D#5 - F#5 - B5 -  -  .
      C   E5/G5 C6 - G5 E5 - G5 -
      D   F#5/A5 D6 - A5 F#5 - A5 -
      Em  B5 -  G5 E5 -  F#5 G5 -
      Em  B5 -  -  -  .  E5 F#5 G5
      Am  A5 -  C6 -  B5 A5 G5 -
      B   F#5 - D#5 - B4 -  D#5 -
      Em  E5 -  -  G5 F#5 E5 D5 -
      Em  E5 -  -  -  -  -  .  .`,
  },
  forge: {
    bpm: 170, drums: 'heavy',
    bars: `
      Cm  C5/C5 . Eb5 C5 G5 - F5 Eb5
      Cm  C5/C5 . Eb5 F5 F#5 F5 Eb5 C5
      Ab  Ab5 - G5 Eb5 - C5 Eb5 -
      Bb  D5 -  F5 -  Bb5 - F5 -
      Cm  C5/C5 . Eb5 C5 G5 - F5 Eb5
      Cm  C5/C5 . Eb5 G5 C6 - Bb5 G5
      Fm  Ab5 - F5 C5 -  F5 Ab5 -
      G   G5 -  B5 -  D6 -  -  .
      Eb  G5 -  -  Eb5 Bb4 - Eb5 -
      Bb  F5 -  -  D5 Bb4 - D5 -
      Cm  Eb5 - G5 -  C6 -  Bb5 G5
      Ab  Ab5 - -  G5 Eb5 - C5 -
      Fm  Ab5 - G5 F5 -  C5 F5 -
      G   G5 -  F5 D5 -  B4 D5 -
      Cm  C5 -  Eb5 - G5 -  C6 -
      G   B5 -  G5 -  D5 -  .  .`,
  },
};

// 16 steps a bar: k = kick, s = snare, h = hat
const DRUMS = {
  light: 'k...h...s...h.h.',
  drive: 'k.h.s.h.k.k.s.h.',
  heavy: 'k.h.s.hkk.k.s.ss',
};
const NAMES = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const pitch = (n) => { // "F#5" to a midi number
  const m = /^([A-G])([#b]?)(\d)$/.exec(n);
  if (!m) throw new Error(`bad note ${n}`);
  return 12 * (Number(m[3]) + 1) + NAMES[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
};

// Turns a tune into steps of {lead, back, bass, drum}; notes are [midi, length in steps].
export function compile({ bars, drums }) {
  const steps = [];
  let held = null;
  for (const line of bars.trim().split('\n')) {
    const [chord, ...cells] = line.trim().split(/\s+/);
    if (cells.length !== 8) throw new Error(`a bar needs 8 notes: ${line.trim()}`);
    const minor = chord.endsWith('m'), root = pitch(chord.replace(/m$/, '') + '3'), tri = [0, minor ? 3 : 4, 7, 12];
    const low = root - 12 - (root >= pitch('G3') ? 12 : 0);
    cells.forEach((cell, i) => {
      for (const half of [0, 1]) {
        const s = i * 2 + half, step = { drum: DRUMS[drums][s] };
        const split = cell.split('/');
        const note = split.length === 2 ? split[half] : half ? '-' : cell;
        if (note === '-') { if (held) held[1]++; } else if (note === '.') held = null; else step.lead = held = [pitch(note), 1];
        // Broken chords behind the tune, a bouncing octave bass under it.
        if (drums !== 'light' || s % 2 === 0) step.back = [root + 12 + tri[[0, 1, 2, 3, 2, 1, 2, 1][(drums === 'light' ? s / 2 : s) % 8]], 1];
        if (drums === 'light' ? s % 4 === 0 : s % 2 === 0) step.bass = [low + (s % 4 === 2 || (drums === 'light' && s % 8 === 4) ? 12 : 0), drums === 'light' ? 3 : 2];
        steps.push(step);
      }
    });
  }
  return steps;
}

const hz = (m) => 440 * 2 ** ((m - 69) / 12);

// Plays into any audio context, so the same code can be rendered and measured.
export function createPlayer(ac, out) {
  const pulse = (duty) => { const n = 24, re = new Float32Array(n), im = new Float32Array(n); for (let k = 1; k < n; k++) { re[k] = Math.sin(2 * Math.PI * k * duty) / (k * Math.PI) * 2; im[k] = (1 - Math.cos(2 * Math.PI * k * duty)) / (k * Math.PI) * 2; } return ac.createPeriodicWave(re, im); };
  const wide = pulse(0.25), thin = pulse(0.125);
  const noise = ac.createBuffer(1, ac.sampleRate / 4, ac.sampleRate), d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  function note(wave, midi, t, len, vol, vibrato) {
    const o = ac.createOscillator(), g = ac.createGain();
    if (typeof wave === 'string') o.type = wave; else o.setPeriodicWave(wave);
    o.frequency.value = hz(midi);
    if (vibrato && len > 0.3) { const l = ac.createOscillator(), a = ac.createGain(); l.frequency.value = 6; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(hz(midi) * 0.008, t + 0.3); l.connect(a).connect(o.frequency); l.start(t); l.stop(t + len); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.004);
    g.gain.linearRampToValueAtTime(vol * 0.6, t + Math.min(0.12, len * 0.6)); g.gain.setValueAtTime(vol * 0.6, t + len * 0.85); g.gain.linearRampToValueAtTime(0, t + len);
    o.connect(g).connect(out); o.start(t); o.stop(t + len + 0.01);
  }
  function drum(kind, t) {
    if (kind === 'k') {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle';
      o.frequency.setValueAtTime(170, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.1);
      g.gain.setValueAtTime(0.5, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
      o.connect(g).connect(out); o.start(t); o.stop(t + 0.14); return;
    }
    const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(), len = kind === 's' ? 0.12 : 0.035;
    s.buffer = noise; f.type = 'highpass'; f.frequency.value = kind === 's' ? 1200 : 6500;
    g.gain.setValueAtTime(kind === 's' ? 0.24 : 0.1, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
    s.connect(f).connect(g).connect(out); s.start(t); s.stop(t + len);
  }
  return function playStep(step, t, len) {
    if (step.lead) note(wide, step.lead[0], t, step.lead[1] * len * 0.96, 0.2, true);
    if (step.back) note(thin, step.back[0], t, step.back[1] * len * 0.9, 0.07);
    if (step.bass) note('triangle', step.bass[0], t, step.bass[1] * len * 0.85, 0.34);
    if (step.drum !== '.') drum(step.drum, t);
  };
}

// ---- the live player
const VOLUME = 0.42;
const KEY = 'snackbox-music';
let on = true, want = null, playing = null, steps, at = 0, next = 0, hurry = 1, live = null;
try { on = localStorage.getItem(KEY) !== 'off'; } catch {}
export const musicOn = () => on;

function start() {
  if (live) { const { bus, ac } = live; bus.gain.setTargetAtTime(0, ac.currentTime, 0.04); setTimeout(() => bus.disconnect(), 400); live = null; }
  playing = null;
}
export function setMusic(value) { on = value; try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch {} if (!on) start(); }
export function music(name, speed = 1) { want = name; hurry = speed; }

// Call often. Notes are lined up a moment ahead, so a slow frame can't be heard.
export function pumpMusic(ac, out) {
  if (!ac || ac.state !== 'running') return;
  if (!on || want !== playing) { if (playing) start(); if (!on || !want) return; }
  if (!playing) {
    const bus = ac.createGain(); bus.gain.value = VOLUME; bus.connect(out);
    live = { ac, bus, step: createPlayer(ac, bus) };
    playing = want; steps = compile(TUNES[want]); at = 0; next = ac.currentTime + 0.08;
  }
  if (next < ac.currentTime) next = ac.currentTime + 0.05; // the tab was asleep
  const len = 60 / TUNES[playing].bpm / 4 / hurry;
  while (next < ac.currentTime + 0.25) { live.step(steps[at], next, len); at = (at + 1) % steps.length; next += len; }
}
