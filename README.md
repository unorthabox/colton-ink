# colton.ink

Colton Spahmer's portfolio: a networking career first, side projects second,
joined by patch cables made of text.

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
| Port labels and where they lead   | `skills` and `ports` in `src/lib/site.ts` |
| Which cable goes where            | `RUNS` in `src/scenes/patch.ts`           |
| Ports, plugs and cable drawing    | `src/scenes/cabling.ts`                   |
| The wall jacks in the footer      | `src/scenes/jacks.ts`                     |
| Diagrams on project pages         | `src/components/Figure.astro`             |

The lower ports are real links laid over the drawing. Hovering one lights it up
and sends more traffic down its cable. Moving the pointer through the cables
pushes them, and a tap plucks them.

Scenes run on `src/scenes/stage.ts`, a character grid on a canvas. They stop off
screen, when a visitor presses "Pause the cables", and for anyone whose system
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
