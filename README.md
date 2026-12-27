# colton.ink

Colton Spahmer's portfolio: a networking career first, side projects second,
wrapped in a lake made of text.

Astro, static output, deployed by Cloudflare Pages on every push to `main`.
Node 22 (see `.nvmrc`).

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # dist/, plus the security headers in dist/_headers
npm run preview
```

## Changing things

| To change                         | Edit                                      |
| --------------------------------- | ----------------------------------------- |
| Add a side project                | a new Markdown file in `src/content/work` |
| Jobs, strengths, things made      | `src/lib/site.ts`                         |
| Colors, type and layout           | `src/styles/site.css`                     |
| The sunset lake                   | `src/scenes/lake.ts`                      |
| The bass itself                   | `src/scenes/fish.txt`                     |
| The lake bottom in the footer     | `src/scenes/lakebed.ts`                   |
| Diagrams on project pages         | `src/components/Figure.astro`             |

In `fish.txt` each digit is how light that part of the fish is, from 0 (dark
markings) to 9 (pale belly). It is plain text, so redraw it in any editor.

Scenes run on `src/scenes/stage.ts`, a character grid on a canvas. They stop off
screen, when a visitor presses "Pause the water", and for anyone whose system
asks for reduced motion.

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
