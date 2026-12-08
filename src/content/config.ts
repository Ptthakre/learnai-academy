import { defineCollection, z } from 'astro:content';

const lessonsCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    moduleNumber: z.number().int().positive(),
    phase: z.enum([
      'Phase 1: Foundations',
      'Phase 2: Deep Learning & Transformers',
      'Phase 3: Applied AI & Agents',
      'Phase 4: Production Systems',
    ]),
    durationMinutes: z.number().int().positive(),
    description: z.string(),
    keyOutcomes: z.array(z.string()),
    tags: z.array(z.string()),
    hasPythonLab: z.boolean().default(false),
    publishedAt: z.string(),
  }),
});

export const collections = {
  lessons: lessonsCollection,
};
