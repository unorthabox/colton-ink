# Snackbox

Party games for up to 8 people on one couch. The TV shows `colton.ink/snackbox`. Phones
join at `colton.ink/play` with the 4 digit code (or the QR code) and become the controllers.

Everyone types a name → the first player picks a game → the game, with its own setup such as
characters and computer players → results → the first player goes back to the character select,
to the game select, or to the main menu, which shows the big code so more people can join. The
first player can also turn the music off and end a game.

## Play it at home without deploying

```bash
npm install
npm run snackbox
```

Open the address it prints on the laptop plugged into the TV. Phones need to be
on the same wifi. To test alone, add computer players from your phone, or open
`/play/?p=2` in another tab for a second player (WASD to move, J attack, K special,
L block, space jump).

## Put it on colton.ink

The site is static, and phones need a live connection to the TV. That part is a
small Cloudflare Worker in `relay/`, which is already deployed. `wrangler.toml` at the
top of the repo connects it to the site as `SNACKBOX_RELAY`, so merging to `main` is all
it takes to publish a change to the games.

Only when `relay/worker.js` changes, run `cd relay && npx wrangler deploy`, logged in to
the Cloudflare account that has the site. Phones talk to
`colton.ink/snackbox/ws`, and `functions/snackbox/ws.js` hands that to
the Worker, so the site's security policy does not need to change.

## Add a game

A game is a folder in `games/` and one entry in `games/index.js`. The entry has its `id`,
`name`, `blurb`, `cover` picture (640x360, in `public/snackbox/`), `min` players, and
`bots: true` if computer players can fill in. Such a game can be picked by one person, so it
adds the computer players itself and waits until there are `min` players. `again` renames the
"Play again" button. Nothing else outside
the folder changes.

The folder has two files. This is a whole game, where the first to 20 taps wins:

```js
// games/taps/host.js: the TV. Keeps score and decides who won.
export default function create(ctx) {
  const taps = new Map(); // by pid
  const draw = () => { ctx.root.textContent = ctx.players.map((p) => `${p.name}: ${taps.get(p.pid) || 0}`).join('   '); };
  draw();
  return {
    message(p, d) { // something this player's phone sent
      if (!d.tap) return;
      taps.set(p.pid, (taps.get(p.pid) || 0) + 1);
      draw(); ctx.refresh();
      if (taps.get(p.pid) < 20) return;
      const order = [...ctx.players].sort((a, b) => (taps.get(b.pid) || 0) - (taps.get(a.pid) || 0));
      ctx.finish({ title: `${p.name} wins`, color: p.color, ranks: order.map((q, i) => ({ pid: q.pid, name: q.name, color: q.color, place: i + 1, note: `${taps.get(q.pid) || 0} taps` })) });
    },
    view: (p) => ({ taps: taps.get(p.pid) || 0 }), // what this player's phone shows, or null to make them wait
    destroy() {},
  };
}

// games/taps/phone.js: the phone. Shows what it is told and sends what was pressed.
export default function create({ root, send }) {
  const b = document.createElement('button');
  b.className = 'big'; b.onclick = () => send({ tap: 1 });
  root.append(b);
  return { render(view) { b.textContent = `Tap! ${view.taps}`; }, destroy() {} };
}
```

The TV side gets `ctx`: `root` (its part of the page), `players`, `present()` (people whose
phones are connected), `leader()` (the first player), `min`, `bots(1)` and `bots(-1)` (add or
remove a computer player, which has `bot: true`), `memory(p)` (an object kept for that player between rounds),
`send(pid, data)`, `refresh()` (after changing what `view` returns), `immersive(on)` (hides
the corner text) and `finish(result)`. It may also return:

| | |
| --- | --- |
| `step()`, `draw(seconds)`, `second()` | Called 60 times a second, once per picture, once a second |
| `join(p)`, `left(p)`, `changed()` | Someone joined, lost connection, or anything about the players changed |
| `open()` | True while a new player may take a computer player's place in a full room |
| `tune()`, `tempo()` | The music to play. `ctx.menuTune` is the menu's |

Things worth knowing:

- Phones are only remotes. Keep all rules and scores on the TV, so nobody can cheat and a
  phone that reloads carries on.
- A phone screen can `send({ games: 1 })` to go back to picking a game. Only the first player's counts.
- `pad.js` is a ready made thumb stick with buttons, used by the fighting game.
- Start the game's CSS classes with a letter of its own, like `f-` in the fighting game.
- Messages can be up to 4 KB, and free Cloudflare plans have a daily limit, so send changes and
  not a stream of pictures.

# Smashbox, the fighting game

Everything below is in `games/fighter/`. Its name on the menu is in `games/index.js`.

## Add a character

1. Copy `characters/bones.js`, change `id`, `name`, `tagline` and `special`.
2. Add it to the list in `characters/index.js`.

- **Look:** `art.body` is rows of letters, one letter per pixel, facing right, like the
  knight on the home page. `art.colors` says what each letter is. `p` is the player's own
  color, `P` a darker shade of it, `.` is empty. `art.legs` has four versions of the legs:
  standing, two running steps, in the air. Leave it out if there are no legs.
- **Or use pictures:** put PNGs in `public/snackbox/` and replace `art` with
  `images: { idle: '/snackbox/me.png' }`. Optional extra pictures: `run`, `jump`, `attack`,
  `special`, `hurt`. They should face right.
- **Size:** `w` and `h` are the area that can be hit. One pixel of `art` is 5 units.
- **Feel:** `run`, `air` (speed in the air), `jump`, `gravity`, `fall`, `weight` (heavier is
  harder to launch), `jumps`.
- **Moves:** start from `baseMoves({ power, reach, speed })` and replace any of
  `jab side up down`, `nair fair uair dair` (in the air) and
  `nspecial sspecial uspecial dspecial`. `moves.js` explains every number.

`npm test` checks that every character's moves work and that it can get back to the stage.

## Add a map

Add an entry to `maps.js`. The colors come from `THEMES` in `draw.js`.

## Change the music

The tunes are original and written as text: a chord, then eight notes, per bar. The menu's is in
`../../music.js`, and each map plays the tune with its `id` in `tunes.js`. A new map
needs a tune with the same name. M on the TV, or the first player's phone, turns music off.

## Files

Shared by every game:

| File | What it does |
| --- | --- |
| `host.js` | The TV page: room, players, menu, results |
| `phone.js` | The phone page: joining, picking a game, what to do after one |
| `games/index.js` | The list of games |
| `pad.js` | Thumb stick and buttons |
| `config.js`, `avatars.js` | Player limit and colors, the snacks in the lobby |
| `music.js`, `sfx.js` | Music player and menu tune, sound effects |
| `net.js` | Connection to the relay |

Smashbox, in `games/fighter/`:

| File | What it does |
| --- | --- |
| `config.js` | Lives, match length and voting time |
| `sim.js`, `bot.js` | The rules of the fight, and computer players |
| `host.js`, `phone.js` | Its TV and phone screens |
| `draw.js`, `tunes.js` | Pixel art and map music |
