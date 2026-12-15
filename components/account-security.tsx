'use client'

import { useState, type FormEvent } from 'react'
import { authClient } from '@/lib/auth-client'

export function AccountSecurity() {
  const [message, setMessage] = useState('')
  const [success, setSuccess] = useState(false)
  const [busy, setBusy] = useState(false)

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setMessage('')
    setSuccess(false)
    const form = new FormData(event.currentTarget)
    const currentPassword = String(form.get('currentPassword') ?? '')
    const newPassword = String(form.get('newPassword') ?? '')
    const confirmPassword = String(form.get('confirmPassword') ?? '')

    if (newPassword.length < 12) {
      setMessage('Choose a new password with at least 12 characters.')
      return
    }
    if (newPassword !== confirmPassword) {
      setMessage('Your new passwords do not match.')
      return
    }

    const formElement = event.currentTarget
    setBusy(true)
    try {
      const result = await authClient.changePassword({ currentPassword, newPassword, revokeOtherSessions: true })
      if (result.error) {
        setMessage('We could not update your password. Check your current password and try again.')
        return
      }
      formElement.reset()
      setSuccess(true)
      setMessage('Your password was updated. Other active sessions have been signed out.')
    } catch {
      setMessage('We could not update your password just now. Please try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <form onSubmit={onSubmit}>
      <div className="form-field">
        <label htmlFor="currentPassword">Current password</label>
        <input id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required maxLength={128} />
      </div>
      <div className="form-field">
        <label htmlFor="newPassword">New password</label>
        <input id="newPassword" name="newPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
      </div>
      <div className="form-field">
        <label htmlFor="confirmPassword">Confirm new password</label>
        <input id="confirmPassword" name="confirmPassword" type="password" autoComplete="new-password" required minLength={12} maxLength={128} />
      </div>
      <div className="account-actions">
        <button className="primary-button" type="submit" disabled={busy}>{busy ? 'Updating…' : 'Update password'}</button>
      </div>
      {message && <p className={success ? 'form-success' : 'form-error'} role="status">{message}</p>}
    </form>
  )
}
