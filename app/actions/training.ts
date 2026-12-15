'use server'

import { randomUUID } from 'node:crypto'
import { and, eq } from 'drizzle-orm'
import { headers } from 'next/headers'
import { z } from 'zod'
import { auth } from '@/lib/auth'
import { cms } from '@/lib/cms'
import { db } from '@/lib/db'
import { trainingProgress } from '@/lib/db/schema'

const slugSchema = z.string().min(1).max(120)

async function getAuthenticatedUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Sign in to save your training progress.')
  return session.user.id
}

async function getPublishedModule(moduleSlug: string) {
  const module = await cms.getEntry('modules', moduleSlug)
  if (!module || module.data.status !== 'published') throw new Error('This training module is not available.')
  return module
}

export async function markLessonComplete(moduleSlugInput: unknown, lessonIdInput: unknown) {
  const moduleSlug = slugSchema.parse(moduleSlugInput)
  const lessonId = z.string().min(1).max(120).parse(lessonIdInput)
  const userId = await getAuthenticatedUserId()
  const module = await getPublishedModule(moduleSlug)
  if (!module.data.lessons.some((lesson) => lesson.id === lessonId)) throw new Error('That lesson is not part of this module.')

  const [existing] = await db
    .select()
    .from(trainingProgress)
    .where(and(eq(trainingProgress.userId, userId), eq(trainingProgress.moduleSlug, moduleSlug)))
  const completedLessons = [...new Set([...(existing?.completedLessons ?? []), lessonId])]

  await db.insert(trainingProgress).values({
    id: existing?.id ?? randomUUID(),
    userId,
    moduleSlug,
    completedLessons,
    assessmentScore: existing?.assessmentScore ?? null,
    assessmentPassed: existing?.assessmentPassed ?? false,
    updatedAt: new Date(),
  }).onConflictDoUpdate({
    target: [trainingProgress.userId, trainingProgress.moduleSlug],
    set: { completedLessons, updatedAt: new Date() },
  })

  return completedLessons
}

export async function submitAssessment(moduleSlugInput: unknown, answersInput: unknown) {
  const moduleSlug = slugSchema.parse(moduleSlugInput)
  const answers = z.array(z.number().int().min(0).max(20)).max(30).parse(answersInput)
  const userId = await getAuthenticatedUserId()
  const module = await getPublishedModule(moduleSlug)
  const questions = module.data.questions

  if (answers.length !== questions.length || answers.some((answer, index) => answer >= questions[index].options.length)) {
    throw new Error('Complete every question before submitting the assessment.')
  }

  const [existing] = await db
    .select()
    .from(trainingProgress)
    .where(and(eq(trainingProgress.userId, userId), eq(trainingProgress.moduleSlug, moduleSlug)))
  const completedLessons = new Set(existing?.completedLessons ?? [])
  if (module.data.lessons.some((lesson) => !completedLessons.has(lesson.id))) {
    throw new Error('Complete every lesson before taking the knowledge check.')
  }

  const correctCount = questions.reduce((count, question, index) => count + Number(answers[index] === question.answerIndex), 0)
  const score = Math.round((correctCount / questions.length) * 100)
  const passed = score >= module.data.passMark
  const rationales = questions.map((question, index) => ({ correct: answers[index] === question.answerIndex, rationale: question.rationale }))

  await db.insert(trainingProgress).values({
    id: existing?.id ?? randomUUID(),
    userId,
    moduleSlug,
    completedLessons: existing?.completedLessons ?? [],
    assessmentScore: score,
    assessmentPassed: passed,
    updatedAt: new Date(),
  }).onConflictDoUpdate({
    target: [trainingProgress.userId, trainingProgress.moduleSlug],
    set: { assessmentScore: score, assessmentPassed: passed, updatedAt: new Date() },
  })

  return { score, passed, passMark: module.data.passMark, rationales }
}
