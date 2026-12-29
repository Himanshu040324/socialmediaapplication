'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import AuthCard from '@/components/auth/AuthCard'
import FormError from '@/components/auth/FormError'
import OAuthButtons from '@/components/auth/OAuthButtons'
import SubmitButton from '@/components/auth/SubmitButton'
import TermsCheckbox from '@/components/auth/TermsCheckbox'
import UsernameField from '@/components/auth/UsernameField'
import { parseSignupForm } from '@/lib/validation'
import { signupAction } from './action'

export default function SignupPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [isPending, startTransition] = useTransition()
  const [strength, setStrength] = useState(0)
  const [passwordVal, setPasswordVal] = useState('')

  function getStrength(pw) {
    let score = 0
    if (pw.length >= 8) score++
    if (/[A-Z]/.test(pw)) score++
    if (/[0-9]/.test(pw)) score++
    if (/[^A-Za-z0-9]/.test(pw)) score++
    return score
  }

  function handlePasswordChange(e) {
    const val = e.target.value
    setPasswordVal(val)
    setStrength(getStrength(val))
  }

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
      if (result?.error) {
        setError(result.error)
      } else if (result?.success) {
        setSuccess(true)
      }
    })
  }

  const strengthLabels = ['', 'Weak', 'Fair', 'Good', 'Strong']
  const strengthColors = ['', '#e05555', '#e09955', '#9f94f0', '#5dcaa5']

  if (success) {
    return (
      <div className="login-root">
        <div className="bg-grid" aria-hidden="true" />
        <div className="bg-orb orb-1" aria-hidden="true" />
        <div className="bg-orb orb-2" aria-hidden="true" />

        <main className="login-card success-card">
          <div className="success-icon">
            <svg width="40" height="40" viewBox="0 0 40 40" fill="none">
              <circle cx="20" cy="20" r="19" stroke="var(--mv-accent)" strokeWidth="1.5" />
              <path d="M12 20.5l6 6 10-12" stroke="var(--mv-accent)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 className="heading" style={{ textAlign: 'center', marginBottom: '10px' }}>Check your email</h1>
          <p className="subheading" style={{ textAlign: 'center', lineHeight: '1.7' }}>
            We sent a confirmation link to your email. Click it to activate your account and start using sma.
          </p>
          <Link href="/login" className="back-link">Back to sign in</Link>
        </main>

        <style>{`
          .login-root {
            min-height: 100vh; background: var(--mv-bg);
            display: flex; align-items: center; justify-content: center;
            padding: 24px; position: relative; overflow: hidden;
            font-family: 'Syne', sans-serif;
          }
          .bg-grid {
            position: absolute; inset: 0;
            background-image: linear-gradient(var(--mv-border) 1px, transparent 1px), linear-gradient(90deg, var(--mv-border) 1px, transparent 1px);
            background-size: 48px 48px; opacity: 0.35;
            mask-image: radial-gradient(ellipse 80% 80% at 50% 50%, black 20%, transparent 100%);
          }
          .bg-orb { position: absolute; border-radius: 50%; filter: blur(80px); pointer-events: none; }
          .orb-1 { width: 520px; height: 520px; background: var(--mv-primary); opacity: 0.07; top: -180px; right: -160px; animation: orb-drift 14s ease-in-out infinite alternate; }
          .orb-2 { width: 400px; height: 400px; background: var(--mv-pink); opacity: 0.05; bottom: -140px; left: -120px; animation: orb-drift 18s ease-in-out infinite alternate-reverse; }
          @keyframes orb-drift { from { transform: translate(0,0); } to { transform: translate(30px,20px); } }
          .login-card { position: relative; z-index: 10; width: 100%; max-width: 420px; background: var(--mv-surface); border: 0.5px solid var(--mv-border); border-radius: 20px; padding: 40px 36px; animation: card-in 0.6s cubic-bezier(0.16,1,0.3,1) both; }
          @keyframes card-in { from { opacity: 0; transform: translateY(24px) scale(0.97); } to { opacity: 1; transform: translateY(0) scale(1); } }
          .success-card { display: flex; flex-direction: column; align-items: center; gap: 16px; text-align: center; }
          .success-icon { animation: pop-in 0.5s 0.2s cubic-bezier(0.16,1,0.3,1) both; }
          @keyframes pop-in { from { opacity:0; transform: scale(0.6); } to { opacity:1; transform: scale(1); } }
          .heading { font-size: 24px; font-weight: 700; color: var(--mv-text); letter-spacing: -0.02em; margin: 0; }
          .subheading { font-size: 14px; color: var(--mv-muted); margin: 0; font-weight: 400; }
          .back-link { margin-top: 8px; font-size: 13px; color: var(--mv-accent); text-decoration: none; font-weight: 500; }
          .back-link:hover { color: var(--mv-text); }
        `}</style>
      </div>
    )
  }

  return (
    <AuthCard title="Create account" subtitle="Join sma and start connecting">
      <form onSubmit={handleSubmit} className="form" noValidate>
        <UsernameField />

        {/* Email */}
        <div className="field">
          <label htmlFor="email" className="field-label">Email</label>
          <div className="input-wrap">
            <svg className="input-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="1" y="3" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.2" />
              <path d="M1 5.5L8 9.5L15 5.5" stroke="currentColor" strokeWidth="1.2" />
            </svg>
            <input
              id="email" name="email" type="email"
              autoComplete="email" placeholder="you@example.com"
              className="input" required
            />
          </div>
        </div>

        {/* Password */}
        <div className="field">
          <label htmlFor="password" className="field-label">Password</label>
          <div className="input-wrap">
            <svg className="input-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
              <path d="M5 7V5a3 3 0 016 0v2" stroke="currentColor" strokeWidth="1.2" />
              <circle cx="8" cy="10.5" r="1" fill="currentColor" />
            </svg>
            <input
              id="password" name="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="new-password" placeholder="Min. 8 characters"
              className="input" required
              onChange={handlePasswordChange}
            />
            <button type="button" className="eye-btn"
              onClick={() => setShowPassword(p => !p)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}>
              {showPassword ? (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2" />
                  <line x1="2" y1="2" x2="14" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2" />
                </svg>
              )}
            </button>
          </div>
          {/* Password strength bar */}
          {passwordVal.length > 0 && (
            <div className="strength-wrap">
              <div className="strength-bars">
                {[1, 2, 3, 4].map(n => (
                  <div key={n} className="strength-bar"
                    style={{ background: n <= strength ? strengthColors[strength] : 'var(--mv-border)' }}
                  />
                ))}
              </div>
              <span className="strength-label" style={{ color: strengthColors[strength] }}>
                {strengthLabels[strength]}
              </span>
            </div>
          )}
        </div>

        {/* Confirm Password */}
        <div className="field">
          <label htmlFor="confirm" className="field-label">Confirm password</label>
          <div className="input-wrap">
            <svg className="input-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
              <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
              <path d="M5 7V5a3 3 0 016 0v2" stroke="currentColor" strokeWidth="1.2" />
              <path d="M6 10.5l1.5 1.5 2.5-2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <input
              id="confirm" name="confirm"
              type={showConfirm ? 'text' : 'password'}
              autoComplete="new-password" placeholder="Repeat your password"
              className="input" required
            />
            <button type="button" className="eye-btn"
              onClick={() => setShowConfirm(p => !p)}
              aria-label={showConfirm ? 'Hide password' : 'Show password'}>
              {showConfirm ? (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2" />
                  <line x1="2" y1="2" x2="14" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
                </svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.2" />
                  <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2" />
                </svg>
              )}
            </button>
          </div>
        </div>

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
        .eye-btn { position: absolute; right: 14px; background: none; border: none; cursor: pointer; color: var(--mv-dim); padding: 0; display: flex; align-items: center; transition: color 0.15s; }
        .eye-btn:hover { color: var(--mv-muted); }
        .strength-wrap { display: flex; align-items: center; gap: 8px; margin-top: 2px; }
        .strength-bars { display: flex; gap: 4px; flex: 1; }
        .strength-bar { height: 3px; flex: 1; border-radius: 2px; transition: background 0.3s; }
        .strength-label { font-size: 11px; font-weight: 500; min-width: 36px; text-align: right; transition: color 0.3s; }
        .divider { display: flex; align-items: center; gap: 12px; margin: 20px 0; animation: fade-up 0.5s 0.25s cubic-bezier(0.16,1,0.3,1) both; }
        .divider-line { flex: 1; height: 0.5px; background: var(--mv-border); }
        .divider-text { font-size: 12px; color: var(--mv-dim); white-space: nowrap; letter-spacing: 0.04em; }
      `}</style>
    </AuthCard>
  )
}