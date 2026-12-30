# colton.ink

Colton Spahmer's portfolio: a resume and side projects, inside a small pixel art
dungeon game.

Astro, static output, deployed by Cloudflare Pages on every push to `main`.
Node 22 (see `.nvmrc`).

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # dist/, plus the security headers in dist/_headers
npm run preview
```

## Changing things

| To change                            | Edit                     |
| ------------------------------------ | ------------------------ |
| Jobs, projects, games, section names | `src/lib/site.ts`        |
| About me and 3D models text          | `src/pages/index.astro`  |
| Colors, type and layout              | `src/styles/site.css`    |
| The game                             | `src/scripts/quest.js`   |
| Snackbox, the party games            | `src/snackbox/README.md` |

## The game

One canvas with no game library. The knight, skeletons, armor and gargoyles are
drawn from strings of letters, one letter per pixel, with a small color table
beside each. The level is laid out by the lists near the top of the file:
`PLAT` (floating stones), `BL` (gold blocks), `ZONE` (clickable buildings),
`GATE` and `MOBS`.

- Every section can be reached without playing: from the menu, by clicking a
  gold block or a building, or by scrolling.
- Hitting a block pauses the game and scrolls to its section. "Resume game" or
  Escape returns to the same spot.
- Left alone, the knight plays by itself. It stands still for visitors whose
  system asks for reduced motion.

Earlier versions of the site are in the history: a text art bonsai at 6415d05
and a patch panel at 3e7f8fd.

## Rules worth keeping

- There is no email address on the site, on purpose. Contact goes through
  LinkedIn.
- `scripts/build-headers.mjs` writes a content security policy that only allows
  the site's own files. Anything loaded from another host will be blocked.

## Resume

`resume/resume.html` is the source and `public/resume.pdf` is built from it with
WeasyPrint (`apt install weasyprint`). Cloudflare does not build it, so commit
the PDF.

```bash
npm run resume       # public/resume.pdf, with no contact email
npm run resume:full  # ~/assets-archive/, with the email from resume/private.json
```
