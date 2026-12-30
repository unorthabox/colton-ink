/**
 * Plays the built site and its game over home wifi, without Cloudflare:
 *   npm run smash
 * Same protocol as worker.js, which describes it.
 */
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { randomInt, randomUUID } from "node:crypto";
import { networkInterfaces } from "node:os";
import { extname, join, normalize, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { WebSocketServer } from "ws";

const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ico": "image/x-icon", ".pdf": "application/pdf" };
const dist = fileURLToPath(new URL("../dist", import.meta.url));

export function startRelay({ port = 4322, grace = 60_000 } = {}) {
  const lan = Object.values(networkInterfaces()).flat().find((n) => n.family === "IPv4" && !n.internal)?.address;
  const rooms = new Map();
  const send = (ws, o) => ws?.readyState === 1 && ws.send(JSON.stringify(o));

  const server = createServer(async (req, res) => {
    const path = decodeURIComponent(new URL(req.url, "http://x").pathname);
    let file = normalize(join(dist, path));
    if (file !== dist && !file.startsWith(dist + sep)) return res.writeHead(403).end();
    if (!extname(file)) {
      if (!path.endsWith("/")) return res.writeHead(302, { Location: path.replace(/^\/+/, "/") + "/" }).end();
      file = join(file, "index.html");
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, { "Content-Type": TYPES[extname(file)] || "application/octet-stream" }).end(body);
    } catch {
      res.writeHead(404).end("Not found");
    }
  });

  const wss = new WebSocketServer({ server, path: "/super-smashed-bros/ws", maxPayload: 4096 });
  wss.on("connection", (ws, req) => {
    ws.on("error", () => {});
    const q = new URL(req.url, "http://x").searchParams;
    const refuse = (why) => { send(ws, { t: "err", why }); ws.close(4004, why); };
    let { code, key, pid, role } = Object.fromEntries(q);
    let room = rooms.get(code);
    ws.alive = true;
    ws.on("pong", () => { ws.alive = true; });

    if (role === "host") {
      if (!code) {
        if (rooms.size > 5000) return refuse("busy");
        do code = String(randomInt(10000)).padStart(4, "0"); while (rooms.has(code));
        room = { key: randomUUID(), players: new Map() };
        rooms.set(code, room);
      } else if (!room || room.key !== key) return refuse("no-room");
      clearTimeout(room.end);
      const old = room.host;
      room.host = ws;
      old?.close(4000, "replaced");
      send(ws, { t: "room", code, key: room.key, lan: lan && `http://${lan}:${server.address().port}` });
      for (const [id, p] of room.players) { send(ws, { t: "join", pid: id }); send(p, { t: "host", up: true }); }
    } else {
      if (!room) return refuse("no-room");
      if (!/^[a-z0-9]{12,40}$/.test(pid || "")) return refuse("bad-id");
      const old = room.players.get(pid);
      if (!old && room.players.size >= 16) return refuse("full");
      room.players.set(pid, ws);
      old?.close(4000, "replaced");
      send(ws, { t: "host", up: !!room.host });
      send(room.host, { t: "join", pid });
    }

    ws.on("message", (data, binary) => {
      if (binary) return;
      const text = String(data);
      if (text === "ping") return ws.send("pong");
      let msg;
      try { msg = JSON.parse(text); } catch { return; }
      if (role !== "host") return room.players.get(pid) === ws && send(room.host, { t: "m", pid, d: msg });
      if (room.host !== ws || !msg) return;
      for (const [id, p] of room.players) {
        if (msg.kick === id) { send(p, { t: "err", why: "full" }); room.players.delete(id); p.close(4004, "full"); }
        else if (msg.to === "*" || msg.to === id) send(p, { d: msg.d });
      }
    });
    ws.on("close", () => {
      if (role !== "host") {
        if (room.players.get(pid) === ws) { room.players.delete(pid); send(room.host, { t: "leave", pid }); }
      } else if (room.host === ws) {
        room.host = null;
        for (const p of room.players.values()) send(p, { t: "host", up: false });
        room.end = setTimeout(() => {
          for (const p of room.players.values()) { send(p, { t: "err", why: "ended" }); p.close(4004, "ended"); }
          rooms.delete(code);
        }, grace);
        room.end.unref();
      }
    });
  });
  // Notice phones that vanished without saying goodbye.
  const beat = setInterval(() => wss.clients.forEach((ws) => { if (!ws.alive) return ws.terminate(); ws.alive = false; ws.ping(); }), 10_000);
  server.on("close", () => clearInterval(beat));

  return new Promise((done) => server.listen(port, () => done({ server, wss, lan, port: server.address().port })));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { port, lan } = await startRelay({ port: Number(process.env.PORT) || 4322 });
  console.log(`\n  On the TV or laptop:  http://localhost:${port}/super-smashed-bros/\n  On phones:            http://${lan || "this computer's address"}:${port}/play/\n`);
}
