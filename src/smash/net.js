// Realtime connection to the relay, with reconnecting. Protocol: relay/worker.js
const base = () => `${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/super-smashed-bros/ws`;

function connect(query, on) {
  let ws, tries = 0, stopped = false, timer, pinger, lastPong = 0;
  const open = () => {
    ws = new WebSocket(`${base()}?${new URLSearchParams(query())}`);
    const mine = ws;
    ws.onopen = () => {
      lastPong = Date.now();
      clearInterval(pinger);
      pinger = setInterval(() => {
        if (Date.now() - lastPong > 12000) { mine.close(); lost(mine); return; }
        if (mine.readyState === 1) mine.send('ping');
      }, 4000);
    };
    ws.onmessage = (e) => {
      if (mine !== ws) return;
      lastPong = Date.now();
      if (e.data === 'pong') return;
      tries = 0;
      on.message(JSON.parse(e.data));
    };
    ws.onclose = (e) => lost(mine, e.code);
  };
  const lost = (which, code) => {
    if (which !== ws || stopped) return;
    ws = null;
    clearInterval(pinger);
    if (code === 4000) { stopped = true; on.replaced?.(); return; }
    if (code === 4004) { stopped = true; return; }
    on.down?.(++tries);
    timer = setTimeout(open, Math.min(4000, 300 * tries));
  };
  open();
  return {
    send(o) { if (ws?.readyState === 1) ws.send(JSON.stringify(o)); },
    stop() { stopped = true; clearTimeout(timer); clearInterval(pinger); ws?.close(); },
    // Phones freeze background pages; check the line as soon as one comes back.
    wake() { if (!stopped && !ws) { clearTimeout(timer); open(); } },
  };
}

export function hostRoom(on) {
  const KEY = 'smash-room';
  const saved = () => { try { return JSON.parse(sessionStorage.getItem(KEY)); } catch { return null; } };
  const start = () => connect(() => ({ role: 'host', ...(saved() || {}) }), {
    down: on.down,
    replaced: on.replaced,
    message(m) {
      if (m.t === 'room') { sessionStorage.setItem(KEY, JSON.stringify({ code: m.code, key: m.key })); on.room(m); }
      else if (m.t === 'join') on.join(m.pid);
      else if (m.t === 'leave') on.leave(m.pid);
      else if (m.t === 'm') on.message(m.pid, m.d);
      else if (m.t === 'err') {
        const had = saved();
        sessionStorage.removeItem(KEY);
        if (had) link = start(); else on.down(99);
      }
    },
  });
  let link = start();
  return { to: (pid, d) => link.send({ to: pid, d }), kick: (pid) => link.send({ kick: pid }) };
}

export function joinRoom(code, pid, on) {
  return connect(() => ({ role: 'player', code, pid }), on);
}
