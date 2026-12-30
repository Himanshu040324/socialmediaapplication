'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import AuthCard from '@/components/auth/AuthCard'
import EmailField from '@/components/auth/EmailField'
import FormError from '@/components/auth/FormError'
import NewPasswordFields from '@/components/auth/NewPasswordFields'
import OAuthButtons from '@/components/auth/OAuthButtons'
import SubmitButton from '@/components/auth/SubmitButton'
import TermsCheckbox from '@/components/auth/TermsCheckbox'
import UsernameField from '@/components/auth/UsernameField'
import { parseSignupForm } from '@/lib/validation'
import { signupAction } from './action'

export default function SignupPage() {
  const [error, setError] = useState('')
  const [isPending, startTransition] = useTransition()

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')

    const formData = new FormData(e.target)
    const { error: formError } = parseSignupForm(formData)
    if (formError) {
      setError(formError)
      return
    }

    startTransition(async () => {
      const result = await signupAction(formData)
      if (result?.error) setError(result.error)
    })
  }

  return (
    <AuthCard title="Create account" subtitle="Join sma and start connecting">
      <form onSubmit={handleSubmit} className="form" noValidate>
        <UsernameField />
        <EmailField />
        <NewPasswordFields />
        <TermsCheckbox />
        <FormError message={error} />
        <SubmitButton isPending={isPending} pendingLabel="Creating account...">
          Create account
        </SubmitButton>
      </form>

      {/* Divider */}
      <div className="divider">
        <span className="divider-line" />
        <span className="divider-text">or continue with</span>
        <span className="divider-line" />
      </div>

      {/* OAuth */}
      <OAuthButtons verb="Sign up" onError={setError} />

      <p className="signup-text">
        Already have an account?{' '}
        <Link href="/login" className="signup-link">Sign in</Link>
      </p>

      <style>{`
        .divider { display: flex; align-items: center; gap: 12px; margin: 20px 0; animation: fade-up 0.5s 0.25s cubic-bezier(0.16,1,0.3,1) both; }
        .divider-line { flex: 1; height: 0.5px; background: var(--mv-border); }
        .divider-text { font-size: 12px; color: var(--mv-dim); white-space: nowrap; letter-spacing: 0.04em; }
      `}</style>
    </AuthCard>
  )
}