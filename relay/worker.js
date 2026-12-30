/**
 * The realtime relay for Super Smashed Bros, as a Cloudflare Worker.
 *
 * It only passes messages between one TV and its phones. The game itself runs
 * on the TV. Each 4 digit room is one Durable Object, which sleeps between
 * messages and forgets the room a minute after its TV leaves.
 *
 * relay/local.mjs speaks the same protocol for playing without Cloudflare:
 *   TV     ?role=host                 gets {t:"room", code, key}
 *          ?role=host&code=&key=      takes the same room back after a reload
 *   phone  ?role=player&code=&pid=    pid is a random id the phone keeps
 *   TV receives   {t:"join"|"leave", pid} and {t:"m", pid, d}
 *   TV sends      {to: pid | "*", d} or {kick: pid}
 *   phone receives {t:"host", up} and {d}, and sends plain JSON
 */
import { DurableObject } from "cloudflare:workers";

const GRACE = 60_000;
const MAX_PHONES = 16;
const MAX_MESSAGE = 4096;

export default {
  async fetch(request, env) {
    if (request.headers.get("Upgrade") !== "websocket") return new Response("This address is for the game.", { status: 426 });
    const url = new URL(request.url);
    // Only pages on the same site may connect.
    const origin = request.headers.get("Origin");
    if (!origin || new URL(origin).host !== url.host) return new Response("Wrong origin", { status: 403 });

    const code = url.searchParams.get("code");
    if (code) {
      if (!/^\d{4}$/.test(code)) return refuse("no-room");
      return room(env, code).fetch(request);
    }
    if (url.searchParams.get("role") !== "host") return refuse("no-room");
    for (let i = 0; i < 12; i++) {
      const pick = String(crypto.getRandomValues(new Uint32Array(1))[0] % 10000).padStart(4, "0");
      url.searchParams.set("code", pick);
      url.searchParams.set("new", "1");
      const res = await room(env, pick).fetch(new Request(url, request));
      if (res.status !== 409) return res;
    }
    return refuse("busy");
  },
};

const room = (env, code) => env.ROOMS.get(env.ROOMS.idFromName(code));

/** Browsers can't read a failed handshake, so accept, say why, and close. */
function refuse(why) {
  const [client, server] = Object.values(new WebSocketPair());
  server.accept();
  server.send(JSON.stringify({ t: "err", why }));
  server.close(4004, why);
  return new Response(null, { status: 101, webSocket: client });
}

export class Room extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env);
    // Answers keep-alive pings without waking the room up.
    ctx.setWebSocketAutoResponse(new WebSocketRequestResponsePair("ping", "pong"));
  }

  sockets(role) {
    return this.ctx.getWebSockets(role).filter((ws) => !ws.deserializeAttachment()?.gone);
  }

  async fetch(request) {
    const q = new URL(request.url).searchParams;
    const code = q.get("code");
    const key = await this.ctx.storage.get("key");
    if (q.get("role") === "host") {
      let mine = key;
      if (q.get("new")) {
        if (key) return new Response("taken", { status: 409 });
        mine = crypto.randomUUID();
        await this.ctx.storage.put("key", mine);
      } else if (!key || q.get("key") !== key) return refuse("no-room");
      for (const old of this.sockets("host")) this.drop(old, 4000, "replaced");
      await this.ctx.storage.deleteAlarm();
      const { client, server } = this.accept("host", {});
      server.send(JSON.stringify({ t: "room", code, key: mine }));
      for (const p of this.sockets("player")) {
        server.send(JSON.stringify({ t: "join", pid: p.deserializeAttachment().pid }));
        p.send(JSON.stringify({ t: "host", up: true }));
      }
      return new Response(null, { status: 101, webSocket: client });
    }

    const pid = q.get("pid") || "";
    if (!key) return refuse("no-room");
    if (!/^[a-z0-9]{12,40}$/.test(pid)) return refuse("bad-id");
    for (const old of this.sockets("player")) if (old.deserializeAttachment().pid === pid) this.drop(old, 4000, "replaced");
    if (this.sockets("player").length >= MAX_PHONES) return refuse("full");
    const { client, server } = this.accept("player", { pid });
    const host = this.sockets("host")[0];
    server.send(JSON.stringify({ t: "host", up: !!host }));
    host?.send(JSON.stringify({ t: "join", pid }));
    return new Response(null, { status: 101, webSocket: client });
  }

  accept(role, data) {
    const [client, server] = Object.values(new WebSocketPair());
    this.ctx.acceptWebSocket(server, [role]);
    server.serializeAttachment({ role, ...data });
    return { client, server };
  }

  drop(ws, code, why) {
    ws.serializeAttachment({ ...ws.deserializeAttachment(), gone: true });
    try { ws.close(code, why); } catch {}
  }

  webSocketMessage(ws, text) {
    const me = ws.deserializeAttachment();
    if (me.gone || typeof text !== "string" || text.length > MAX_MESSAGE) return;
    let msg;
    try { msg = JSON.parse(text); } catch { return; }
    if (me.role === "player") {
      this.sockets("host")[0]?.send(JSON.stringify({ t: "m", pid: me.pid, d: msg }));
      return;
    }
    for (const p of this.sockets("player")) {
      const { pid } = p.deserializeAttachment();
      if (msg.kick === pid) {
        p.send(JSON.stringify({ t: "err", why: "full" }));
        this.drop(p, 4004, "full");
      } else if (msg.to === "*" || msg.to === pid) p.send(JSON.stringify({ d: msg.d }));
    }
  }

  async webSocketClose(ws) { await this.left(ws); }
  async webSocketError(ws) { await this.left(ws); }

  async left(ws) {
    const me = ws.deserializeAttachment();
    if (!me || me.gone) return;
    this.drop(ws, 1000, "bye");
    if (me.role === "player") this.sockets("host")[0]?.send(JSON.stringify({ t: "leave", pid: me.pid }));
    else {
      for (const p of this.sockets("player")) p.send(JSON.stringify({ t: "host", up: false }));
      await this.ctx.storage.setAlarm(Date.now() + GRACE);
    }
  }

  async alarm() {
    if (this.sockets("host").length) return;
    for (const p of this.sockets("player")) {
      p.send(JSON.stringify({ t: "err", why: "ended" }));
      this.drop(p, 4004, "ended");
    }
    await this.ctx.storage.deleteAll();
  }
}
