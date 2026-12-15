'use client'

import { useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { LockKeyhole } from 'lucide-react'
import { authClient } from '@/lib/auth-client'

type AuthFormProps = { mode: 'sign-in' | 'sign-up'; children?: ReactNode }

export function AuthForm({ mode, children }: AuthFormProps) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const isSignUp = mode === 'sign-up'

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setBusy(true)
    const form = new FormData(event.currentTarget)
    const username = String(form.get('username') ?? '').trim()
    const email = String(form.get('email') ?? '').trim()
    const password = String(form.get('password') ?? '')

    try {
      if (isSignUp) {
        const name = String(form.get('name') ?? '').trim()
        const confirmPassword = String(form.get('confirmPassword') ?? '')
        if (!/^[a-zA-Z0-9_.]{3,30}$/.test(username)) {
          setMessage('Choose an ID with 3–30 letters, numbers, dots, or underscores.')
          return
        }
        if (password.length < 12) {
          setMessage('Use a password with at least 12 characters.')
          return
        }
        if (password !== confirmPassword) {
          setMessage('Those passwords do not match.')
          return
        }
        const result = await authClient.signUp.email({ name, email, username, password })
        if (result.error) {
          setMessage('We could not create this account. Check the details or try another trainee ID.')
          return
        }
      } else {
        const result = await authClient.signIn.username({ username, password })
        if (result.error) {
          setMessage('That ID and password could not be verified. Please try again.')
          return
        }
      }
      router.replace('/')
      router.refresh()
    } catch {
      setMessage('We could not complete sign-in just now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-story" aria-label="About Alto Learning Studio">
        <a href="/sign-in" className="brand-lockup" aria-label="Alto Learning Studio home">
          <span className="brand-mark">A</span>
          <span><span className="brand-name">Alto</span><br /><span className="brand-caption">Learning studio</span></span>
        </a>
        <div className="auth-story-copy">
          <span className="eyebrow">A thoughtful start</span>
          <h1>Good support begins with good judgment.</h1>
          <p>Build the habits behind reliable virtual assistance: protect information, communicate clearly, and know when to pause and verify.</p>
          <div className="auth-steps" aria-label="Onboarding path">
            <span className="auth-step">01&nbsp; Learn</span>
            <span className="auth-step">02&nbsp; Practice</span>
            <span className="auth-step">03&nbsp; Check your judgment</span>
          </div>
        </div>
        <p className="auth-story-foot">Independent training materials · No employer affiliation implied</p>
      </section>
      <section className="auth-panel">
        <div className="auth-box">
          <h2>{isSignUp ? 'Create your trainee ID' : 'Welcome back'}</h2>
          <p>{isSignUp ? 'Set up a personal account to save your learning progress.' : 'Sign in to continue your onboarding.'}</p>
          <form onSubmit={onSubmit}>
            {isSignUp && <>
              <div className="form-field">
                <label htmlFor="name">Your name</label>
                <input id="name" name="name" autoComplete="name" required maxLength={80} placeholder="How should we address you?" />
              </div>
              <div className="form-field">
                <label htmlFor="email">Email address</label>
                <input id="email" name="email" type="email" autoComplete="email" required maxLength={254} placeholder="you@example.com" />
              </div>
            </>}
            <div className="form-field">
              <label htmlFor="username">Trainee ID</label>
              <input id="username" name="username" autoComplete="username" required minLength={3} maxLength={30} pattern="[A-Za-z0-9_.]{3,30}" placeholder="Enter your trainee ID" />
            </div>
            <div className="form-field">
              <label htmlFor="password">Password</label>
              <input id="password" name="password" type="password" autoComplete={isSignUp ? 'new-password' : 'current-password'} required minLength={isSignUp ? 12 : 1} maxLength={128} placeholder={isSignUp ? 'At least 12 characters' : 'Enter your password'} />
            </div>
            {isSignUp && <div className="form-field">
              <label htmlFor="confirmPassword">Confirm password</label>
              <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={128} placeholder="Re-enter your password" />
            </div>}
            <button className="primary-button auth-submit" type="submit" disabled={busy}>
              {busy ? 'Please wait…' : isSignUp ? 'Create account' : 'Sign in'}
            </button>
            {message && <p className="form-error" role="alert">{message}</p>}
          </form>
          {children}
          <div className="auth-security-note">
            <LockKeyhole size={15} aria-hidden="true" />
            <span>Your account is protected by individual password-based sign-in. Choose a password you do not use elsewhere.</span>
          </div>
        </div>
      </section>
    </main>
  )
}
