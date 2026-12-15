import { z } from 'zod'
import { defaultSchema, defineCollection, defineConfig } from 'v0-cms/config'

const lessonSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  duration: z.string().min(1),
  script: z.string().min(1),
  takeaway: z.string().min(1),
})

const questionSchema = z.object({
  prompt: z.string().min(1),
  options: z.array(z.string().min(1)).min(2),
  answerIndex: z.number().int().min(0),
  rationale: z.string().min(1),
})

export default defineConfig({
  collections: {
    modules: defineCollection({
      label: 'Training modules',
      schema: defaultSchema.extend({
        sequence: z.number().int().min(1),
        duration: z.string().min(1),
        overview: z.string().min(1),
        lessons: z.array(lessonSchema).min(1),
        questions: z.array(questionSchema).min(1),
        passMark: z.number().int().min(1).max(100).default(75),
      }),
    }),
  },
})
