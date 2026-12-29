"use client";

import { createClient } from "@/utils/supabase/client";

const PROVIDERS = [
  {
    id: "google",
    name: "Google",
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="none">
        <path
          d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844a4.14 4.14 0 01-1.796 2.716v2.259h2.908c1.702-1.567 2.684-3.875 2.684-6.615z"
          fill="#4285F4"
        />
        <path
          d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 009 18z"
          fill="#34A853"
        />
        <path
          d="M3.964 10.71A5.41 5.41 0 013.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 000 9c0 1.452.348 2.827.957 4.042l3.007-2.332z"
          fill="#FBBC05"
        />
        <path
          d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 00.957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z"
          fill="#EA4335"
        />
      </svg>
    ),
  },
  {
    id: "github",
    name: "GitHub",
    icon: (
      <svg width="18" height="18" viewBox="0 0 18 18" fill="currentColor">
        <path
          fillRule="evenodd"
          clipRule="evenodd"
          d="M9 0C4.03 0 0 4.03 0 9c0 3.98 2.58 7.35 6.16 8.54.45.08.62-.19.62-.43v-1.5c-2.5.54-3.03-1.2-3.03-1.2-.41-1.04-1-1.32-1-1.32-.82-.56.06-.55.06-.55.9.06 1.38.93 1.38.93.8 1.37 2.1.97 2.61.74.08-.58.31-.97.57-1.19-1.99-.23-4.09-1-4.09-4.43 0-.98.35-1.78.93-2.4-.09-.23-.4-1.14.09-2.37 0 0 .76-.24 2.48.93A8.67 8.67 0 019 4.36c.77 0 1.54.1 2.26.3 1.72-1.17 2.48-.93 2.48-.93.49 1.23.18 2.14.09 2.37.58.62.93 1.42.93 2.4 0 3.44-2.1 4.2-4.1 4.42.32.28.61.82.61 1.65v2.45c0 .24.16.52.62.43A9.01 9.01 0 0018 9C18 4.03 13.97 0 9 0z"
        />
      </svg>
    ),
  },
];

// `verb` is what screen readers announce: "Sign in" or "Sign up".
export default function OAuthButtons({ verb, onError }) {
  async function handleClick({ id, name }) {
    onError("");

    // On success this sends the browser to the provider's own page.
    const { error } = await createClient().auth.signInWithOAuth({
      provider: id,
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });

    if (error) onError(`Could not open ${name}. Please try again.`);
  }

  return (
    <div className="oauth-row">
      {PROVIDERS.map((provider) => (
        <button
          key={provider.id}
          type="button"
          className="oauth-btn"
          aria-label={`${verb} with ${provider.name}`}
          onClick={() => handleClick(provider)}
        >
          {provider.icon}
          {provider.name}
        </button>
      ))}
      <style>{`
        .oauth-row {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 10px;
          animation: fade-up 0.5s 0.3s cubic-bezier(0.16, 1, 0.3, 1) both;
        }
        .oauth-btn {
          height: 42px;
          display: flex;
          align-items: center;
          justify-content: center;
          gap: 8px;
          background: var(--mv-surface-2);
          border: 0.5px solid var(--mv-border);
          border-radius: 10px;
          color: var(--mv-muted);
          font-size: 13px;
          font-weight: 500;
          font-family: "Syne", sans-serif;
          cursor: pointer;
          transition:
            border-color 0.15s,
            color 0.15s,
            background 0.15s;
          letter-spacing: 0.02em;
        }
        .oauth-btn:hover {
          border-color: var(--mv-primary);
          color: var(--mv-text);
          background: #1a1a30;
        }
      `}</style>
    </div>
  );
}
