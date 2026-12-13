import { defineCollection, z } from 'astro:content';

const lessonsCollection = defineCollection({
  type: 'content',
  schema: z.object({
    title: z.string(),
    moduleNumber: z.number().int().positive(),
    phase: z.enum([
      'Stage 0: Conceptual Foundations & Taxonomy of AI',
      'Stage 1: Mathematical & Programming Foundations',
      'Stage 2: Classical Machine Learning & Search',
      'Stage 3: Deep Learning Fundamentals',
      'Stage 4: Modern Frontier AI (LLMs, Multimodal & RL)',
      'Stage 5: Production Systems, Optimization & Governance',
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
