import Link from 'next/link'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { AuthForm } from '@/components/auth-form'

export default async function SignUpPage() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (session?.user) redirect('/')

  return (
    <AuthForm mode="sign-up">
      <p className="auth-switch">Already have a trainee ID? <Link href="/sign-in">Sign in</Link></p>
    </AuthForm>
  )
}
