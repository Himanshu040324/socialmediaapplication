// `isDangerous` makes it red, for something that can't be undone.
export default function SubmitButton({
  isPending,
  pendingLabel,
  disabled = false,
  isDangerous = false,
  children,
}) {
  return (
    <>
      <button
        type="submit"
        className={isDangerous ? "submit-btn submit-btn-dangerous" : "submit-btn"}
        disabled={isPending || disabled}
      >
        {isPending ? (
          <span className="btn-inner">
            <span className="spinner" />
            {pendingLabel}
          </span>
        ) : (
          <span className="btn-inner">
            {children}
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
              <path d="M3 8h10M9 4l4 4-4 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
        )}
      </button>
      <style>{`
        .submit-btn { height: 46px; background: var(--mv-primary); border: none; border-radius: 10px; color: var(--mv-text); font-size: 14px; font-weight: 600; font-family: 'Syne', sans-serif; cursor: pointer; transition: opacity 0.15s, transform 0.1s; letter-spacing: 0.03em; margin-top: 2px; }
        .submit-btn-dangerous { background: #b3304c; }
        .submit-btn:hover:not(:disabled) { opacity: 0.88; }
        .submit-btn:active:not(:disabled) { transform: scale(0.98); }
        .submit-btn:disabled { opacity: 0.5; cursor: not-allowed; }
        .btn-inner { display: flex; align-items: center; justify-content: center; gap: 8px; }
        .spinner { width: 14px; height: 14px; border: 2px solid rgba(232,234,255,0.3); border-top-color: var(--mv-text); border-radius: 50%; animation: spin 0.7s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </>
  );
}
