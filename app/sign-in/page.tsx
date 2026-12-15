import Link from 'next/link'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { AuthForm } from '@/components/auth-form'

export default async function SignInPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) redirect('/')

  return (
    <AuthForm mode="sign-in">
      <p className="auth-switch">New to the learning studio? <Link href="/sign-up">Create your trainee ID</Link></p>
    </AuthForm>
  )
}
