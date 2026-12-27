// @ts-check
import { defineConfig } from "astro/config";

// https://astro.build/config
export default defineConfig({
  site: "https://colton.ink",
  output: "static",
  build: {
    // Emit /about/index.html style paths — clean URLs on Cloudflare Pages.
    format: "directory",
  },
  vite: {
    // Inlined data: fonts would be blocked by the font-src rule in _headers.
    build: { assetsInlineLimit: 0 },
  },
  server: {
    // Dev server is previewed from Colton's Mac over the LAN.
    host: true,
    port: 4321,
  },
});
