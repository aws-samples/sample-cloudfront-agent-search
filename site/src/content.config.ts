import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const docs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/docs' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    group: z.enum(['Set up', 'Daily use', 'Care', 'Reference', 'Policies']),
    order: z.number(),
    updated: z.coerce.date(),
  }),
});

const journal = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/journal' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    category: z.enum(['Tea', 'Coffee', 'Water', 'Engineering', 'Release notes']),
    tags: z.array(z.string()).min(2).max(4),
    author: z.enum(['juniper-quillfeather', 'barnaby-thistlewick', 'odalys-fernwright', 'pip-marlowe-sedge']),
    // The inline SVG drawn at the top of the article (src/components/ArticleFigure.astro).
    figure: z.object({
      kind: z.enum(['scale', 'kettle', 'curve', 'bars']),
      value: z.number().optional(),
      ring: z.string().optional(),
      readout: z.string().optional(),
      bars: z.array(z.object({ label: z.string(), value: z.number() })).optional(),
      unit: z.string().optional(),
      caption: z.string(),
    }),
  }),
});

export const collections = { docs, journal };
