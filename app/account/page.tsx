import Link from 'next/link'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { ArrowLeft, LockKeyhole } from 'lucide-react'
import { auth } from '@/lib/auth'
import { AccountSecurity } from '@/components/account-security'

export default async function AccountPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')

  return (
    <main className="main-column">
      <header className="topbar">
        <Link href="/" className="mobile-brand" aria-label="Return to learning dashboard">
          <span className="brand-mark">A</span><span className="brand-name">Alto learning studio</span>
        </Link>
        <div className="breadcrumb"><Link href="/">My learning</Link><span>/</span><strong>Account security</strong></div>
        <Link href="/" className="secondary-button"><ArrowLeft size={15} /> Back to learning</Link>
      </header>
      <section className="account-panel">
        <div className="eyebrow"><LockKeyhole size={14} /> Account settings</div>
        <h1>Password &amp; sign-in</h1>
        <p>Your trainee ID is <strong>{session.user.username ?? session.user.email}</strong>. Your password is private and can be changed below.</p>
        <AccountSecurity />
      </section>
    </main>
  )
}
