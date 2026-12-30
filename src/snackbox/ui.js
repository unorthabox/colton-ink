// Small helpers for the pages.
export const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };

// A player card on the TV. picture is a canvas.
export function card({ name, color, connected = true }, note, picture, on) {
  const d = el('li', `card ${on ? 'on' : ''} ${connected ? '' : 'gone'}`);
  d.style.setProperty('--c', color);
  d.append(el('span', 'note', note), picture, el('strong', '', name));
  return d;
}

export const waitingFor = (players) => !players.length ? '' : players.length > 3 ? `Waiting for ${players.length} players` : `Waiting for ${players.map((p) => p.name).join(', ')}`;
