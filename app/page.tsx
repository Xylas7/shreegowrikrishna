import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { eq } from 'drizzle-orm'
import { auth } from '@/lib/auth'
import { cms } from '@/lib/cms'
import { db } from '@/lib/db'
import { trainingProgress } from '@/lib/db/schema'
import { TrainingDashboard } from '@/components/training-dashboard'

export default async function HomePage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  const [entries, savedProgress] = await Promise.all([
    cms.getEntries('modules'),
    db.select().from(trainingProgress).where(eq(trainingProgress.userId, session.user.id)),
  ])
  const modules = entries
    .filter((entry) => entry.data.status === 'published')
    .sort((left, right) => left.data.sequence - right.data.sequence)
    .map((entry) => ({
      slug: entry.slug,
      title: entry.title,
      description: entry.data.description ?? 'Scenario-based practice for trusted virtual assistant work.',
      sequence: entry.data.sequence,
      duration: entry.data.duration,
      overview: entry.data.overview,
      passMark: entry.data.passMark,
      lessons: entry.data.lessons,
      questions: entry.data.questions,
    }))

  return (
    <TrainingDashboard
      displayName={session.user.name}
      username={session.user.username ?? session.user.email}
      modules={modules}
      progress={savedProgress.map((item) => ({
        moduleSlug: item.moduleSlug,
        completedLessons: item.completedLessons,
        assessmentScore: item.assessmentScore,
        assessmentPassed: item.assessmentPassed,
      }))}
    />
  )
}
