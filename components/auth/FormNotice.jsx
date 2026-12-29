// The good-news version of FormError.
export default function FormNotice({ message }) {
  if (!message) return null;

  return (
    <>
      <div className="notice-box" role="status">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2" />
          <path d="M4.5 7l2 2 3-3" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        {message}
      </div>
      <style>{`
        .notice-box { display: flex; align-items: center; gap: 8px; padding: 11px 14px; background: rgba(80,200,120,0.08); border: 0.5px solid rgba(80,200,120,0.25); border-radius: 8px; font-size: 13px; color: #60c080; }
        .notice-box svg { flex-shrink: 0; }
      `}</style>
    </>
  );
}
