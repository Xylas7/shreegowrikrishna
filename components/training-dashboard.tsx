'use client'

import { useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ArrowLeft, ArrowRight, BookOpen, Check, CheckCircle2, ChevronRight,
  CircleHelp, Clock3, Compass, Laptop, LogOut, LockKeyhole, Play,
  ShieldCheck, Sparkles, TriangleAlert, UserRound, Video,
} from 'lucide-react'
import { authClient } from '@/lib/auth-client'
import { markLessonComplete, submitAssessment } from '@/app/actions/training'

type Lesson = { id: string; title: string; duration: string; script: string; takeaway: string }
type Question = { prompt: string; options: string[]; answerIndex: number; rationale: string }
type LearningModule = {
  slug: string; title: string; description: string; sequence: number; duration: string;
  overview: string; passMark: number; lessons: Lesson[]; questions: Question[]
}
type SavedProgress = {
  moduleSlug: string; completedLessons: string[]; assessmentScore: number | null; assessmentPassed: boolean
}
type AssessmentResult = {
  score: number; passed: boolean; passMark: number; rationales: { correct: boolean; rationale: string }[]
}

export function TrainingDashboard({
  displayName,
  username,
  modules,
  progress: initialProgress,
}: {
  displayName: string; username: string; modules: LearningModule[]; progress: SavedProgress[]
}) {
  const [activePage, setActivePage] = useState<'overview' | 'lessons' | 'assessment'>('overview')
  const [activeSlug, setActiveSlug] = useState(modules[0]?.slug ?? '')
  const [lessonIndex, setLessonIndex] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [savingLesson, setSavingLesson] = useState(false)
  const [answers, setAnswers] = useState<number[]>([])
  const [assessmentStarted, setAssessmentStarted] = useState(false)
  const [assessmentBusy, setAssessmentBusy] = useState(false)
  const [assessmentMessage, setAssessmentMessage] = useState('')
  const [result, setResult] = useState<AssessmentResult | null>(null)
  const [focusNotice, setFocusNotice] = useState(false)
  const [progress, setProgress] = useState(initialProgress)
  const module = modules.find((item) => item.slug === activeSlug) ?? modules[0]
  const moduleProgress = progress.find((item) => item.moduleSlug === module?.slug)
  const completedLessons = moduleProgress?.completedLessons ?? []
  const activeLesson = module?.lessons[lessonIndex]
  const allLessonsComplete = Boolean(module && module.lessons.every((lesson) => completedLessons.includes(lesson.id)))
  const modulePercent = module ? Math.round((completedLessons.length / module.lessons.length) * 85 + (moduleProgress?.assessmentPassed ? 15 : 0)) : 0
  const initials = displayName.split(/\s+/).map((part) => part[0]).join('').slice(0, 2).toUpperCase()
  const availableModules = useMemo(() => modules.filter((item) => item.sequence > 0).sort((left, right) => left.sequence - right.sequence), [modules])

  function canOpenModule(candidate: LearningModule) {
    if (candidate.sequence === 1) return true
    for (let sequence = 1; sequence < candidate.sequence; sequence += 1) {
      const prerequisite = modules.find((item) => item.sequence === sequence)
      if (!prerequisite || !progress.find((item) => item.moduleSlug === prerequisite.slug)?.assessmentPassed) return false
    }
    return true
  }

  useEffect(() => {
    if (!assessmentStarted || result) return
    const remindOnReturn = () => {
      if (document.visibilityState === 'hidden') setFocusNotice(true)
    }
    document.addEventListener('visibilitychange', remindOnReturn)
    window.addEventListener('blur', remindOnReturn)
    return () => {
      document.removeEventListener('visibilitychange', remindOnReturn)
      window.removeEventListener('blur', remindOnReturn)
    }
  }, [assessmentStarted, result])

  function selectPage(page: 'overview' | 'lessons' | 'assessment') {
    setActivePage(page)
    setFocusNotice(false)
    if (page !== 'assessment') setAssessmentStarted(false)
    if (page === 'assessment') {
      setAssessmentStarted(true)
      setResult(null)
      setAnswers(Array(module?.questions.length ?? 0).fill(-1))
    }
  }

  async function completeCurrentLesson() {
    if (!module || !activeLesson || completedLessons.includes(activeLesson.id)) return
    setSavingLesson(true)
    try {
      const updated = await markLessonComplete(module.slug, activeLesson.id)
      setProgress((current) => {
        const previous = current.find((item) => item.moduleSlug === module.slug)
        const next: SavedProgress = {
          moduleSlug: module.slug,
          completedLessons: updated,
          assessmentScore: previous?.assessmentScore ?? null,
          assessmentPassed: previous?.assessmentPassed ?? false,
        }
        return [...current.filter((item) => item.moduleSlug !== module.slug), next]
      })
      if (lessonIndex < module.lessons.length - 1) setLessonIndex(lessonIndex + 1)
    } catch {
      setAssessmentMessage('We could not save this lesson just now. Please try again.')
    } finally {
      setSavingLesson(false)
    }
  }

  async function gradeAssessment() {
    if (!module || answers.length !== module.questions.length || answers.some((answer) => answer < 0)) return
    setAssessmentBusy(true)
    setAssessmentMessage('')
    try {
      const graded = await submitAssessment(module.slug, answers)
      setResult(graded)
      setProgress((current) => {
        const previous = current.find((item) => item.moduleSlug === module.slug)
        const next: SavedProgress = {
          moduleSlug: module.slug,
          completedLessons: previous?.completedLessons ?? [],
          assessmentScore: graded.score,
          assessmentPassed: graded.passed,
        }
        return [...current.filter((item) => item.moduleSlug !== module.slug), next]
      })
    } catch {
      setAssessmentMessage('We could not submit your answers. Check your connection and try again.')
    } finally {
      setAssessmentBusy(false)
    }
  }

  if (!module) {
    return <main className="main-column"><p>No published training modules are available yet.</p></main>
  }

  return (
    <div className="app-frame">
      <aside className="sidebar" aria-label="Training navigation">
        <Link href="/" className="brand-lockup" aria-label="Alto Learning Studio dashboard">
          <span className="brand-mark">A</span>
          <span><span className="brand-name">Alto</span><br /><span className="brand-caption">Learning studio</span></span>
        </Link>
        <p className="nav-label">Your onboarding</p>
        <nav className="side-nav">
          <button className={`side-link ${activePage === 'overview' ? 'active' : ''}`} onClick={() => selectPage('overview')}><Compass /> Overview</button>
          <button className={`side-link ${activePage === 'lessons' ? 'active' : ''}`} onClick={() => selectPage('lessons')}><BookOpen /> Learning clips</button>
          <button className={`side-link ${activePage === 'assessment' ? 'active' : ''}`} onClick={() => selectPage('assessment')}><CircleHelp /> Knowledge check</button>
          <Link className="side-link" href="/account"><UserRound /> Account security</Link>
        </nav>
        <p className="nav-label module-nav-label">Training modules</p>
        <nav className="side-nav" aria-label="Training modules">
          {availableModules.map((item) => {
            const unlocked = canOpenModule(item)
            const itemProgress = progress.find((saved) => saved.moduleSlug === item.slug)
            return <button key={item.slug} className={`side-link module-nav-link ${activeSlug === item.slug ? 'active' : ''}`} disabled={!unlocked} aria-disabled={!unlocked} onClick={() => { setActiveSlug(item.slug); setLessonIndex(0); selectPage('overview') }} title={!unlocked ? 'Complete earlier modules to unlock this one.' : item.title}>
              {unlocked ? <BookOpen /> : <LockKeyhole />}
              <span className="module-nav-copy"><strong>Module {item.sequence}</strong><span>{itemProgress?.assessmentPassed ? 'Complete' : unlocked ? item.title : 'Locked until earlier modules pass'}</span></span>
            </button>
          })}
        </nav>
        <div className="sidebar-bottom">
          <div className="laptop-note"><strong>Your equipment plan</strong><p>A work laptop is planned for assignment after your first month.</p></div>
          <p className="sidebar-footer">Independent learning material</p>
        </div>
      </aside>

      <main className="main-column">
        <header className="topbar">
          <Link href="/" className="mobile-brand" aria-label="Alto learning studio dashboard">
            <span className="brand-mark">A</span><span className="brand-name">Alto learning studio</span>
          </Link>
          <div className="breadcrumb"><span>Onboarding</span><ChevronRight size={13} /><strong>{activePage === 'overview' ? 'My learning' : activePage === 'lessons' ? 'Learning clips' : 'Knowledge check'}</strong></div>
          <div className="user-chip">
            <span className="avatar" aria-hidden="true">{initials}</span>
            <span className="user-info"><strong>{displayName}</strong><span>ID · {username}</span></span>
            <Link href="/account" className="icon-link" aria-label="Account security"><LockKeyhole /></Link>
            <button className="icon-link" aria-label="Sign out" title="Sign out" onClick={async () => { await authClient.signOut(); window.location.assign('/sign-in') }}><LogOut /></button>
          </div>
        </header>

        <div className="page-content">
          <div className="welcome-row">
            <div>
              <span className="eyebrow">Your first month starts here</span>
              <h1>{activePage === 'overview' ? `Welcome, ${displayName.split(' ')[0]}` : activePage === 'lessons' ? 'Learn the foundations' : 'Knowledge check'}</h1>
              <p>{activePage === 'overview' ? 'Build good habits one thoughtful decision at a time.' : activePage === 'lessons' ? 'Short scenario films, practical takeaways, no filler.' : 'Choose the best response—not just the easiest one.'}</p>
            </div>
            <span className="date-pill"><Clock3 /> Module {module.sequence} of your path</span>
          </div>

          {activePage === 'overview' && <>
            <section className="progress-banner" aria-label="Module progress">
              <div className="progress-copy">
                <div className="progress-ring" aria-hidden="true"><span>{modulePercent}%</span></div>
                <div><h2>{moduleProgress?.assessmentPassed ? 'Module completed' : 'Your progress, at a glance'}</h2><p>{completedLessons.length} of {module.lessons.length} learning clips complete{moduleProgress?.assessmentPassed ? ' · Knowledge check passed' : ''}</p></div>
              </div>
              <div className="progress-meter"><div className="progress-meter-top"><span>Module {module.sequence}</span><span>{modulePercent}%</span></div><div className="meter-track"><div className="meter-fill" style={{ width: `${modulePercent}%` }} /></div></div>
            </section>

            <div className="content-grid">
              <section>
                <div className="section-heading"><h2>Current module</h2><span>{module.duration}</span></div>
                <article className="module-card">
                  <div className="module-cover"><div><span className="module-overline">Module {module.sequence} · Foundations</span><h3>{module.title}</h3><p>{module.description}</p></div><span className="module-stamp">{String(module.sequence).padStart(2, '0')}</span></div>
                  <div className="module-meta"><span className="meta-item"><Video /> {module.lessons.length} short learning clips</span><span className="meta-item"><CircleHelp /> {module.questions.length}-question check</span><span className="meta-item"><ShieldCheck /> Pass mark {module.passMark}%</span></div>
                  <div className="lesson-list">
                    {module.lessons.map((lesson, index) => <div className="lesson-row" key={lesson.id}>
                      <span className={`lesson-check ${completedLessons.includes(lesson.id) ? 'complete' : ''}`}>{completedLessons.includes(lesson.id) ? <Check /> : String(index + 1).padStart(2, '0')}</span>
                      <span className="lesson-row-copy"><strong>{lesson.title}</strong><span>{lesson.duration} · Scenario lesson</span></span>
                      <button className="lesson-row-action" onClick={() => { setLessonIndex(index); selectPage('lessons') }}>{completedLessons.includes(lesson.id) ? 'Review' : 'Open'} <ArrowRight /></button>
                    </div>)}
                  </div>
                  <div className="module-footer"><span className="lesson-progress-label">{allLessonsComplete ? 'All clips complete. Knowledge check unlocked.' : `${module.lessons.length - completedLessons.length} clips left before the check`}</span><button className="primary-button" onClick={() => selectPage(allLessonsComplete ? 'assessment' : 'lessons')}>{allLessonsComplete ? 'Take knowledge check' : 'Continue learning'} <ArrowRight /></button></div>
                </article>
              </section>

              <aside className="side-stack">
                <section className="checkpoint-card">
                  <h2 className="card-title"><span className="card-title-icon"><Sparkles /></span>What you&apos;ll practice</h2>
                  <p>{module.overview}</p>
                  <ul className="checkpoint-list"><li><CheckCircle2 /> Protect information with care</li><li><CheckCircle2 /> Verify before acting on urgency</li><li><CheckCircle2 /> Communicate facts and boundaries</li></ul>
                </section>
                <section className="roadmap-card">
                  <h2 className="card-title"><span className="card-title-icon"><Compass /></span>Your learning path</h2>
                  <p>Later modules build on these fundamentals with tougher, multi-step scenarios.</p>
                  <div className="roadmap-line">
                    <div className="roadmap-step current"><span className="roadmap-dot">{moduleProgress?.assessmentPassed ? <Check size={13} /> : '1'}</span><span>Ethics &amp; trusted support</span></div>
                    <div className="roadmap-step"><span className="roadmap-dot">2</span><span>Client-ready coordination · coming next</span></div>
                    <div className="roadmap-step"><span className="roadmap-dot">3</span><span>Complex scenarios · future module</span></div>
                  </div>
                </section>
              </aside>
            </div>
            <div className="laptop-banner"><Laptop /><p><strong>Equipment onboarding:</strong> a work laptop is planned to be assigned after one month. Until then, use only equipment and channels approved by your training coordinator.</p></div>
          </>}

          {activePage === 'lessons' && activeLesson && <section className="lesson-view">
            <div className="lesson-view-top"><h2>{activeLesson.title}</h2><span className="lesson-progress-label">Clip {lessonIndex + 1} of {module.lessons.length} · {activeLesson.duration}</span></div>
            <div className="lesson-film">
              <div className="film-scene"><span className="film-kicker"><Video /> Alto field note · {activeLesson.duration}</span><h3>{playing ? activeLesson.title : 'A moment to pause. A choice that matters.'}</h3><span className="film-time">{playing ? 'Scene 1 · Consider the situation' : 'Short scenario lesson'}</span></div>
              <div className="film-controls"><button className="film-play" type="button" onClick={() => setPlaying(!playing)} aria-label={playing ? 'Pause lesson' : 'Play lesson'}>{playing ? <span aria-hidden="true">Ⅱ</span> : <Play fill="currentColor" />}</button><div className="film-track" aria-hidden="true"><span style={{ width: playing ? '72%' : '0%' }} /></div><span className="film-time">{playing ? '01:18 / 02:00' : '00:00 / 02:00'}</span></div>
            </div>
            <article className="lesson-copy"><h3>The situation</h3><p>{activeLesson.script}</p><div className="takeaway"><ShieldCheck /><div><strong>Keep in mind</strong>{activeLesson.takeaway}</div></div></article>
            <div className="lesson-actions">
              <button className="secondary-button" onClick={() => selectPage('overview')}><ArrowLeft /> Module overview</button>
              <div className="lesson-nav">
                <button className="secondary-button" disabled={lessonIndex === 0} onClick={() => { setLessonIndex(lessonIndex - 1); setPlaying(false) }}>Previous</button>
                {completedLessons.includes(activeLesson.id) ? <button className="primary-button" onClick={() => lessonIndex < module.lessons.length - 1 ? (setLessonIndex(lessonIndex + 1), setPlaying(false)) : selectPage('assessment')}>{lessonIndex < module.lessons.length - 1 ? 'Next clip' : 'Knowledge check'} <ArrowRight /></button> : <button className="primary-button" disabled={savingLesson} onClick={completeCurrentLesson}>{savingLesson ? 'Saving…' : 'Mark clip complete'} <Check /></button>}
              </div>
            </div>
            {assessmentMessage && <p className="form-error" role="status">{assessmentMessage}</p>}
          </section>}

          {activePage === 'assessment' && <section className="lesson-view">
            <div className="assessment-intro"><TriangleAlert /><p><strong>Take your time. Tab switching is allowed.</strong> This scenario check is for practice. If you leave this page while it is in progress, we&apos;ll show a reminder when you return. Nothing prevents you from switching tabs, and no device activity is recorded.</p></div>
            {focusNotice && <div className="focus-notice" role="status"><TriangleAlert /><p><strong>Welcome back.</strong> Your assessment is still here. Please review your answers before submitting.</p><button className="lesson-row-action" onClick={() => setFocusNotice(false)}>Dismiss</button></div>}
            {!allLessonsComplete ? <article className="question-card"><h3>Complete all the learning clips first.</h3><p className="lesson-progress-label">The knowledge check unlocks when each scenario lesson is marked complete.</p><button className="primary-button" onClick={() => selectPage('lessons')}>Return to learning clips <ArrowRight /></button></article> : <>
              {module.questions.map((question, questionIndex) => <article className="question-card" key={`${module.slug}-${questionIndex}`}>
                <p className="question-number">Scenario {String(questionIndex + 1).padStart(2, '0')} / {module.questions.length}</p>
                <h3>{question.prompt}</h3>
                <div className="option-list" role="radiogroup" aria-label={`Scenario ${questionIndex + 1}`}>
                  {question.options.map((option, optionIndex) => <label key={optionIndex} className={`answer-option ${answers[questionIndex] === optionIndex ? 'selected' : ''}`}>
                    <input type="radio" name={`question-${questionIndex}`} value={optionIndex} checked={answers[questionIndex] === optionIndex} disabled={Boolean(result)} onChange={() => setAnswers((current) => current.map((answer, index) => index === questionIndex ? optionIndex : answer))} />
                    <span>{option}</span>
                  </label>)}
                </div>
                {result && <div className="result-box"><p><strong>{result.rationales[questionIndex]?.correct ? 'Sound judgment.' : 'Review this scenario.'}</strong> {result.rationales[questionIndex]?.rationale}</p></div>}
              </article>)}
              {assessmentMessage && <p className="form-error" role="status">{assessmentMessage}</p>}
              {result && <div className={`result-box ${result.passed ? '' : 'failed'}`} role="status"><h3>{result.passed ? 'Module complete' : 'Not quite yet' } · {result.score}%</h3><p>{result.passed ? 'You passed. Your result is saved to your account.' : `The pass mark is ${result.passMark}%. Review the explanations, revisit any clip, and try again.`}</p></div>}
              <div className="lesson-actions"><button className="secondary-button" onClick={() => selectPage('lessons')}><ArrowLeft /> Review lessons</button>{result ? <button className="primary-button" onClick={() => { setResult(null); setAnswers(Array(module.questions.length).fill(-1)); setAssessmentStarted(true) }}>{result.passed ? 'Retake for practice' : 'Try again'} <ArrowRight /></button> : <button className="primary-button" disabled={assessmentBusy || answers.some((answer) => answer < 0)} onClick={gradeAssessment}>{assessmentBusy ? 'Checking…' : 'Submit answers'} <ArrowRight /></button>}</div>
            </>}
          </section>}
        </div>
      </main>
    </div>
  )
}
