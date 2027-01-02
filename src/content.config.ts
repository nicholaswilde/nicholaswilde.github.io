import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

export const PROJECT_CATEGORIES = [
  'rust-cli',
  'esp32-cyd',
  'mcp',
  'homelab',
  'data-science',
  'woodworking',
  'notes-docs',
] as const;

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      summary: z.string(),
      year: z.string(),
      category: z.enum(PROJECT_CATEGORIES),
      shelves: z.array(z.string()).default([]),
      tags: z.array(z.string()).default([]),
      repo: z.string().optional(),
      url: z.string().optional(),
      flashUrl: z.string().optional(),
      albumUrl: z.string().optional(),
      image: image().optional(),
      role: z.string().default('Owner'),
      stars: z.number().optional(),
      featured: z.boolean().default(false),
      featuredOrder: z.number().optional(),
    }),
});

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({
    title: z.string(),
    summary: z.string(),
    date: z.coerce.date(),
    topics: z.array(z.string()).default([]),
    spotlight: z.boolean().default(false),
    featured: z.boolean().default(false),
    externalUrl: z.string().optional(),
  }),
});

const photos = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/photos' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      caption: z.string(),
      image: image(),
      date: z.string(),
      category: z.enum(['woodworking', 'hardware']),
      projectSlug: z.string().optional(),
      albumUrl: z.string().optional(),
      order: z.number().default(99),
    }),
});

export const collections = { projects, notes, photos };
