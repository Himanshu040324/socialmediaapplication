"use client";

import { useState, useEffect, useTransition, use } from "react";
import Link from "next/link";
import OAuthButtons from "@/components/auth/OAuthButtons";
import { loginAction } from "./actions";

// Set by app/auth/callback/route.js. Only these codes are shown, never text
// taken from the address bar.
const SIGN_IN_ERRORS = new Map([
  ["oauth_cancelled", "Sign-in was cancelled."],
  ["oauth_failed", "Could not sign you in with that account. Please try again."],
]);

// Set by actions/accountActions.js.
const NOTICES = new Map([
  ["account_deleted", "Your account is deleted."],
  [
    "account_deleted_images_left",
    "Your account is deleted, but some of your pictures are still in our storage.",
  ],
]);

export default function LoginPage({ searchParams }) {
  const { message: text, notice, error: errorCode } = use(searchParams);
  const message = NOTICES.get(notice) ?? text;
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState(SIGN_IN_ERRORS.get(errorCode) ?? "");
  const [isPending, startTransition] = useTransition();
  const [particles, setParticles] = useState([]);

  useEffect(() => {
    setParticles(
      Array.from({ length: 20 }, (_, i) => ({
        id: i,
        left: `${Math.random() * 100}%`,
        top: `${Math.random() * 100}%`,
        animationDelay: `${Math.random() * 8}s`,
        animationDuration: `${6 + Math.random() * 6}s`,
        width: `${1 + Math.random() * 2}px`,
        height: `${1 + Math.random() * 2}px`,
        opacity: 0.15 + Math.random() * 0.25,
      })),
    );
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");
    const formData = new FormData(e.target);

    startTransition(async () => {
      const result = await loginAction(formData);
      if (result?.error) setError(result.error);
    });
  }

  return (
    <div className="login-root">
      {/* Animated background grid */}
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-orb orb-1" aria-hidden="true" />
      <div className="bg-orb orb-2" aria-hidden="true" />
      {/* Floating particles */}
      {particles.map((p) => (
        <span
          key={p.id}
          className="particle"
          style={{
            left: p.left,
            top: p.top,
            animationDelay: p.animationDelay,
            animationDuration: p.animationDuration,
            width: p.width,
            height: p.height,
            opacity: p.opacity,
          }}
          aria-hidden="true"
        />
      ))}
      <main className="login-card">
        {/* Logo */}
        <div className="logo-block">
          <div className="logo-mark">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <polygon
                points="14,2 26,9 26,19 14,26 2,19 2,9"
                fill="none"
                stroke="var(--mv-primary)"
                strokeWidth="1.5"
              />
              <polygon
                points="14,7 21,11 21,17 14,21 7,17 7,11"
                fill="var(--mv-primary)"
                opacity="0.25"
              />
              <circle cx="14" cy="14" r="3" fill="var(--mv-accent)" />
            </svg>
          </div>
          <span className="logo-text">sma</span>
        </div>

        <div className="heading-block">
          <h1 className="heading">Welcome back</h1>
          <p className="subheading">Sign in to continue your journey</p>
        </div>

        {/* Success message — e.g. after signup */}
        {message && (
          <div className="message-box" role="status">
            <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
              <circle
                cx="7"
                cy="7"
                r="6"
                stroke="currentColor"
                strokeWidth="1.2"
              />
              <path
                d="M4.5 7l2 2 3-3"
                stroke="currentColor"
                strokeWidth="1.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} className="form" noValidate>
          {/* Email */}
          <div className="field">
            <label htmlFor="email" className="field-label">
              Email
            </label>
            <div className="input-wrap">
              <svg
                className="input-icon"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
              >
                <rect
                  x="1"
                  y="3"
                  width="14"
                  height="10"
                  rx="2"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M1 5.5L8 9.5L15 5.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
              </svg>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                className="input"
                required
              />
            </div>
          </div>

          {/* Password */}
          <div className="field">
            <div className="field-row">
              <label htmlFor="password" className="field-label">
                Password
              </label>
              <Link href="/forgot-password" className="forgot-link">
                Forgot password?
              </Link>
            </div>
            <div className="input-wrap">
              <svg
                className="input-icon"
                width="16"
                height="16"
                viewBox="0 0 16 16"
                fill="none"
              >
                <rect
                  x="3"
                  y="7"
                  width="10"
                  height="7"
                  rx="1.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <path
                  d="M5 7V5a3 3 0 016 0v2"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <circle cx="8" cy="10.5" r="1" fill="currentColor" />
              </svg>
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                placeholder="••••••••"
                className="input"
                required
              />
              <button
                type="button"
                className="eye-btn"
                onClick={() => setShowPassword((p) => !p)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                    <circle
                      cx="8"
                      cy="8"
                      r="2"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                    <line
                      x1="2"
                      y1="2"
                      x2="14"
                      y2="14"
                      stroke="currentColor"
                      strokeWidth="1.2"
                      strokeLinecap="round"
                    />
                  </svg>
                ) : (
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                    <path
                      d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                    <circle
                      cx="8"
                      cy="8"
                      r="2"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div className="error-box" role="alert">
              <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                <circle
                  cx="7"
                  cy="7"
                  r="6"
                  stroke="currentColor"
                  strokeWidth="1.2"
                />
                <line
                  x1="7"
                  y1="4"
                  x2="7"
                  y2="7.5"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                />
                <circle cx="7" cy="10" r="0.7" fill="currentColor" />
              </svg>
              {error}
            </div>
          )}

          {/* Submit */}
          <button type="submit" className="submit-btn" disabled={isPending}>
            {isPending ? (
              <span className="btn-inner">
                <span className="spinner" />
                Signing in...
              </span>
            ) : (
              <span className="btn-inner">
                Sign in
                <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
                  <path
                    d="M3 8h10M9 4l4 4-4 4"
                    stroke="currentColor"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </span>
            )}
          </button>
        </form>

        {/* Divider */}
        <div className="divider">
          <span className="divider-line" />
          <span className="divider-text">or continue with</span>
          <span className="divider-line" />
        </div>

        {/* OAuth */}
        <OAuthButtons verb="Sign in" onError={setError} />

        {/* Sign up link */}
        <p className="signup-text">
          New to sma?{" "}
          <Link href="/signup" className="signup-link">
            Create an account
          </Link>
        </p>
      </main>
      <style>{`
        .login-root {
          min-height: 100vh;
          background: var(--mv-bg);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 24px;
          position: relative;
          overflow: hidden;
          font-family: "Syne", sans-serif;
        }

        /* === BACKGROUND === */
        .bg-grid {
          position: absolute;
          inset: 0;
          background-image:
            linear-gradient(var(--mv-border) 1px, transparent 1px),
            linear-gradient(90deg, var(--mv-border) 1px, transparent 1px);
          background-size: 48px 48px;
          opacity: 0.35;
          mask-image: radial-gradient(
            ellipse 80% 80% at 50% 50%,
            black 20%,
            transparent 100%
          );
        }

        .bg-orb {
          position: absolute;
          border-radius: 50%;
          filter: blur(80px);
          pointer-events: none;
        }
        .orb-1 {
          width: 520px;
          height: 520px;
          background: var(--mv-primary);
          opacity: 0.07;
          top: -180px;
          right: -160px;
          animation: orb-drift 14s ease-in-out infinite alternate;
        }
        .orb-2 {
          width: 400px;
          height: 400px;
          background: var(--mv-pink);
          opacity: 0.05;
          bottom: -140px;
          left: -120px;
          animation: orb-drift 18s ease-in-out infinite alternate-reverse;
        }
        @keyframes orb-drift {
          from {
            transform: translate(0, 0);
          }
          to {
            transform: translate(30px, 20px);
          }
        }

        .particle {
          position: absolute;
          border-radius: 50%;
          background: var(--mv-accent);
          animation: float linear infinite;
          pointer-events: none;
        }
        @keyframes float {
          0% {
            transform: translateY(0px) scale(1);
            opacity: 0;
          }
          10% {
            opacity: 1;
          }
          90% {
            opacity: 1;
          }
          100% {
            transform: translateY(-80px) scale(0.5);
            opacity: 0;
          }
        }

        /* === CARD === */
        .login-card {
          position: relative;
          z-index: 10;
          width: 100%;
          max-width: 420px;
          background: var(--mv-surface);
          border: 0.5px solid var(--mv-border);
          border-radius: 20px;
          padding: 40px 36px;
          animation: card-in 0.6s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        @keyframes card-in {
          from {
            opacity: 0;
            transform: translateY(24px) scale(0.97);
          }
          to {
            opacity: 1;
            transform: translateY(0) scale(1);
          }
        }

        /* === LOGO === */
        .logo-block {
          display: flex;
          align-items: center;
          gap: 10px;
          margin-bottom: 32px;
          animation: fade-up 0.5s 0.1s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .logo-mark {
          display: flex;
          align-items: center;
          justify-content: center;
        }
        .logo-text {
          font-size: 22px;
          font-weight: 700;
          letter-spacing: 0.12em;
          text-transform: lowercase;
          color: var(--mv-text);
        }

        /* === HEADING === */
        .heading-block {
          margin-bottom: 28px;
          animation: fade-up 0.5s 0.15s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .heading {
          font-size: 26px;
          font-weight: 700;
          color: var(--mv-text);
          margin: 0 0 6px;
          letter-spacing: -0.02em;
        }
        .subheading {
          font-size: 14px;
          color: var(--mv-muted);
          margin: 0;
          font-weight: 400;
        }

        /* === FORM === */
        .form {
          display: flex;
          flex-direction: column;
          gap: 18px;
          animation: fade-up 0.5s 0.2s cubic-bezier(0.16, 1, 0.3, 1) both;
        }

        .field {
          display: flex;
          flex-direction: column;
          gap: 7px;
        }
        .field-row {
          display: flex;
          align-items: center;
          justify-content: space-between;
        }
        .field-label {
          font-size: 12px;
          font-weight: 500;
          color: var(--mv-muted);
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
        .forgot-link {
          font-size: 12px;
          color: var(--mv-accent);
          text-decoration: none;
          transition: color 0.15s;
        }
        .forgot-link:hover {
          color: var(--mv-text);
        }

        .input-wrap {
          position: relative;
          display: flex;
          align-items: center;
        }
        .input-icon {
          position: absolute;
          left: 14px;
          color: var(--mv-dim);
          pointer-events: none;
          flex-shrink: 0;
        }
        .input {
          width: 100%;
          height: 44px;
          background: var(--mv-surface-2);
          border: 0.5px solid var(--mv-border);
          border-radius: 10px;
          padding: 0 44px 0 42px;
          font-size: 14px;
          color: var(--mv-text);
          font-family: "Syne", sans-serif;
          outline: none;
          transition:
            border-color 0.2s,
            background 0.2s;
        }
        .input::placeholder {
          color: var(--mv-dim);
        }
        .input:focus {
          border-color: var(--mv-primary);
          background: #1a1a30;
        }
        .eye-btn {
          position: absolute;
          right: 14px;
          background: none;
          border: none;
          cursor: pointer;
          color: var(--mv-dim);
          padding: 0;
          display: flex;
          align-items: center;
          transition: color 0.15s;
        }
        .eye-btn:hover {
          color: var(--mv-muted);
        }

        /* === ERROR === */
        .error-box {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 11px 14px;
          background: rgba(240, 80, 80, 0.08);
          border: 0.5px solid rgba(240, 80, 80, 0.25);
          border-radius: 8px;
          font-size: 13px;
          color: #f07090;
          animation: fade-up 0.2s ease both;
        }

        /* === SUBMIT === */
        .submit-btn {
          height: 46px;
          background: var(--mv-primary);
          border: none;
          border-radius: 10px;
          color: var(--mv-text);
          font-size: 14px;
          font-weight: 600;
          font-family: "Syne", sans-serif;
          cursor: pointer;
          transition:
            opacity 0.15s,
            transform 0.1s;
          letter-spacing: 0.03em;
          margin-top: 4px;
        }
        .submit-btn:hover:not(:disabled) {
          opacity: 0.88;
        }
        .submit-btn:active:not(:disabled) {
          transform: scale(0.98);
        }
        .submit-btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .btn-inner {
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
        }
        .spinner {
          width: 14px;
          height: 14px;
          border: 2px solid rgba(232, 234, 255, 0.3);
          border-top-color: var(--mv-text);
          border-radius: 50%;
          animation: spin 0.7s linear infinite;
        }
        @keyframes spin {
          to {
            transform: rotate(360deg);
          }
        }

        /* === DIVIDER === */
        .divider {
          display: flex;
          align-items: center;
          gap: 12px;
          margin: 24px 0;
          animation: fade-up 0.5s 0.25s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .divider-line {
          flex: 1;
          height: 0.5px;
          background: var(--mv-border);
        }
        .divider-text {
          font-size: 12px;
          color: var(--mv-dim);
          white-space: nowrap;
          letter-spacing: 0.04em;
        }

        /* === SIGN UP === */
        .signup-text {
          text-align: center;
          font-size: 13px;
          color: var(--mv-muted);
          margin: 22px 0 0;
          animation: fade-up 0.5s 0.35s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .signup-link {
          color: var(--mv-accent);
          text-decoration: none;
          font-weight: 500;
          transition: color 0.15s;
        }
        .signup-link:hover {
          color: var(--mv-text);
        }

        /* === SHARED ANIMATION === */
        @keyframes fade-up {
          from {
            opacity: 0;
            transform: translateY(12px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .message-box {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 11px 14px;
          background: rgba(80, 200, 120, 0.08);
          border: 0.5px solid rgba(80, 200, 120, 0.25);
          border-radius: 8px;
          font-size: 13px;
          color: #60c080;
          margin-bottom: 4px;
          animation: fade-up 0.2s ease both;
        }
        .message-box svg {
          flex-shrink: 0;
        }

        /* === RESPONSIVE === */
        @media (max-width: 480px) {
          .login-card {
            padding: 32px 24px;
          }
          .heading {
            font-size: 22px;
          }
        }
      `}</style>
    </div>
  );
}
