// The fighting game's phone side.
import { BTN } from './config.js';
import { CHARACTERS, charById } from './characters/index.js';
import { MAPS } from './maps.js';
import { portrait, drawMapPreview } from './draw.js';
import { createPad } from '../../pad.js';
import { el } from '../../ui.js';
import './fighter.css';

export default function create({ root, send }) {
  root.innerHTML = `
    <section class="f-pick">
      <div class="grid"></div>
      <div class="info">
        <h2></h2><p class="tag"></p>
        <dl><dt>Speed</dt><dd><i class="sp"></i></dd><dt>Power</dt><dd><i class="pw"></i></dd><dt>Weight</dt><dd><i class="wt"></i></dd></dl>
        <p class="spec"></p><button class="lock big" type="button"></button><p class="text"></p>
        <div class="f-bots"><span>Computer players</span><button class="less" type="button" aria-label="Remove a computer player">\u2212</button><b></b><button class="more" type="button" aria-label="Add a computer player">+</button></div>
        <button class="other big quiet" type="button">Back to game select</button>
      </div>
    </section>
    <section class="f-map"><h2>Vote for a map</h2><div class="f-maps"></div></section>
    <section class="f-fight"></section>
    <section class="f-out"><p class="who"></p><h2></h2><p>Watch the TV. You\u2019re back in for the next fight.</p></section>`;
  const $ = (s) => root.querySelector(s);
  const pad = createPad($('.f-fight'), [
    { bit: BTN.SHIELD, label: 'Block', color: '#6cc7dc', key: 'l' },
    { bit: BTN.SPECIAL, label: 'Special', color: '#c07bff', key: 'k' },
    { bit: BTN.ATTACK, label: 'Attack', color: '#ff6b5e', key: 'j' },
    { bit: BTN.JUMP, label: 'Jump', color: '#ffd23e', key: ' ' },
  ], send);
  const portraits = [];
  let v = null, was = '', raf = 0;

  for (const ch of CHARACTERS) {
    const b = el('button'), cv = el('canvas'); b.type = 'button'; b.dataset.id = ch.id; cv.width = 118; cv.height = 128;
    b.append(cv, el('span', '', ch.name)); b.onclick = () => send({ char: ch.id });
    portraits.push({ cv, ch }); $('.grid').append(b);
  }
  for (const m of MAPS) {
    const b = el('button'), cv = el('canvas'); b.type = 'button'; b.dataset.id = m.id; cv.width = 480; cv.height = 270; drawMapPreview(cv, m);
    b.append(cv, el('span', '', m.name)); b.onclick = () => send({ vote: m.id }); $('.f-maps').append(b);
  }
  $('.lock').onclick = () => send({ lock: !v.locked });
  $('.less').onclick = () => send({ bots: -1 });
  $('.more').onclick = () => send({ bots: 1 });
  $('.other').onclick = () => send({ games: 1 });
  const mark = (box, id, disabled) => { for (const b of $(box).children) { const on = b.dataset.id === id; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.disabled = !!disabled; } };
  const anim = (ms) => { raf = requestAnimationFrame(anim); if (v?.phase === 'pick') for (const p of portraits) portrait(p.cv, p.ch, v.color, ms / 1000, { cheer: v.locked && p.ch.id === v.char }); };
  raf = requestAnimationFrame(anim);

  return {
    render(game, me) { // game = view() from host.js, me = {name, color, leader}
      v = { ...game, color: me.color };
      const phase = v.phase === 'fight' && v.place ? 'out' : v.phase;
      if (phase !== was) { was = root.dataset.phase = phase; pad.release(); }
      if (phase === 'pick') {
        const ch = charById(v.char), bar = (s, x) => { $(s).style.width = `${Math.max(12, Math.min(100, x))}%`; };
        mark('.grid', v.char, v.locked);
        $('.info h2').textContent = ch.name; $('.tag').textContent = ch.tagline; $('.spec').textContent = ch.special;
        bar('.sp', (ch.run - 4) * 14); bar('.wt', (ch.weight - 60) * 1.3); bar('.pw', (ch.moves.side.hits[0].dmg - 9) * 10);
        $('.lock').textContent = v.locked ? 'Locked in! Tap to change' : `Fight as ${ch.name}`; $('.lock').classList.toggle('on', v.locked);
        $('.info .text').textContent = v.short ? (me.leader ? 'You need one more player. Get a friend, or add a computer player.' : 'One more player is needed.') : v.locked && v.waiting.length ? `Waiting for ${v.waiting.join(', ')}` : '';
      }
      if (phase === 'pick') { $('.f-bots').hidden = $('.other').hidden = !me.leader; $('.f-bots b').textContent = v.bots; }
      if (phase === 'map') mark('.f-maps', v.vote);
      if (phase === 'fight') pad.render(me, v.stocks);
      if (phase === 'out') { $('.f-out .who').textContent = me.name; $('.f-out h2').textContent = v.place === 1 ? 'You won!' : `Out! #${v.place}`; }
    },
    release: () => pad.release(),
    destroy() { cancelAnimationFrame(raf); pad.destroy(); },
  };
}
