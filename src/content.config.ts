import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";

/** One Markdown file per project. Add a file and it appears on the site. */
const work = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/work" }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    order: z.number(),
    /** Which drawing goes with it; see components/Figure.astro. */
    figure: z.enum(["mission-control", "homelab"]).optional(),
  }),
});

export const collections = { work };
