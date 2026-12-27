# colton.ink

Colton Spahmer's portfolio: a networking career first, side projects second,
wrapped around a bonsai made of text.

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
| The tree's branches and links     | `branches` in `src/lib/site.ts`           |
| The tree's shape                  | `src/scenes/tree.ts`                      |
| The root beside the text          | `src/scenes/roots.ts`                     |
| Fallen petals in the footer       | `src/scenes/ground.ts`                    |
| Bark, petal and packet drawing    | `src/scenes/wood.ts`                      |
| Diagrams on project pages         | `src/components/Figure.astro`             |

The tree is a joke about spanning tree, the protocol that gives a network one
loop-free path to everything. Every clump of leaves is a real link, and white
packets climb from the root bridge to each one. Any heading marked `data-root`
gets a branch of the root beside it.

A complete patch panel version of the site is in the history at commit 3e7f8fd.

Scenes run on `src/scenes/stage.ts`, a character grid on a canvas. They stop off
screen, when a visitor presses "Pause the petals", and for anyone whose system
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
