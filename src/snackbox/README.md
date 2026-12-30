# Snackbox

A couch fighting game for up to 8 players. The TV shows
`colton.ink/snackbox`, phones join at `colton.ink/play` with the
4 digit code (or the QR code) and become the controllers.

Lobby, where everyone presses ready → choose a fighter → vote for a map → fight → results → again,
or back to the main menu so more people can join.
The first person in can add computer players and end a fight.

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
small Cloudflare Worker in `relay/`. Do these once:

1. `cd relay && npx wrangler deploy` (log in to the Cloudflare account that has the site)
2. In Cloudflare: Workers & Pages → the colton.ink Pages project → Settings →
   Bindings → Add → Service binding. Variable name `SNACKBOX_RELAY`, service `snackbox-relay`.
3. Redeploy the site, for example by merging.

Run step 1 again only when `relay/worker.js` changes. Phones talk to
`colton.ink/snackbox/ws`, and `functions/snackbox/ws.js` hands that to
the Worker, so the site's security policy does not need to change.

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

The tunes are original and written as text in `music.js`: a chord, then eight notes, per
bar. `menu` plays between fights, and each map plays the tune with its `id`. A new map
needs a tune with the same name. M on the TV, or the first player's phone, turns music off.

## Files

| File | What it does |
| --- | --- |
| `config.js` | Lives, match length, player limit and colors |
| `sim.js` | The rules of the fight, with no drawing or network |
| `bot.js` | Computer players |
| `host.js` | The TV page |
| `phone.js` | The phone page |
| `draw.js`, `sfx.js` | Pixel art and sound effects |
| `music.js` | The tunes |
| `net.js` | Connection to the relay |
