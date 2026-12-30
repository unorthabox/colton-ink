// Small synthesized sounds, so there are no audio files to load. Browsers keep
// sound off until someone clicks or presses a key on the TV page.
let ac, out;
export const audio = () => [ac, out];
export const soundOn = () => ac?.state === 'running';
export function unlock() {
  if (!ac) {
    ac = new AudioContext();
    out = ac.createDynamicsCompressor();
    const g = ac.createGain(); g.gain.value = 0.35;
    out.connect(g).connect(ac.destination);
  }
  ac.resume();
}
function tone(type, from, to, len, vol, delay = 0) {
  const t = ac.currentTime + delay, o = ac.createOscillator(), g = ac.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  o.connect(g).connect(out); o.start(t); o.stop(t + len);
}
let noiseBuf;
function noise(len, vol, freq) {
  noiseBuf ??= (() => { const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; })();
  const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
  s.buffer = noiseBuf; f.type = 'lowpass'; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(80, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5, len);
}
const SOUNDS = {
  hit: ({ power = 40 }) => { const p = Math.min(1, power / 160); noise(0.1 + p * 0.25, 0.5 + p * 0.5, 1200 + p * 3000); tone('square', 220 - p * 90, 50, 0.1 + p * 0.15, 0.4); },
  block: () => tone('triangle', 500, 380, 0.09, 0.4),
  break: () => { noise(0.5, 0.8, 6000); tone('sawtooth', 700, 60, 0.5, 0.3); },
  jump: () => tone('square', 240, 430, 0.09, 0.1),
  swing: ({ heavy }) => noise(heavy ? 0.16 : 0.08, 0.13, heavy ? 1400 : 2400),
  whoosh: () => noise(0.18, 0.16, 1800),
  shoot: () => tone('square', 760, 260, 0.14, 0.2),
  slam: () => { noise(0.3, 0.8, 700); tone('sine', 110, 35, 0.3, 0.8); },
  ko: () => { noise(0.8, 1, 5000); tone('sawtooth', 180, 30, 0.8, 0.7); },
  join: () => { tone('square', 440, 440, 0.08, 0.25); tone('square', 660, 660, 0.12, 0.25, 0.08); },
  ready: () => { tone('square', 660, 660, 0.07, 0.25); tone('square', 990, 990, 0.14, 0.25, 0.07); },
  tick: () => tone('square', 520, 520, 0.1, 0.3),
  go: () => tone('square', 1040, 1040, 0.4, 0.35),
  win: () => [523, 659, 784, 1047].forEach((f, i) => tone('square', f, f, i === 3 ? 0.5 : 0.14, 0.3, i * 0.14)),
};
export const sfx = (name, data = {}) => { if (soundOn()) SOUNDS[name]?.(data); };
