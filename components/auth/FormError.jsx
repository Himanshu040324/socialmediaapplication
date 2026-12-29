export default function FormError({ message }) {
  if (!message) return null;

  return (
    <>
      <div className="error-box" role="alert">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.2" />
          <line x1="7" y1="4" x2="7" y2="7.5" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
          <circle cx="7" cy="10" r="0.7" fill="currentColor" />
        </svg>
        {message}
      </div>
      <style>{`
        .error-box { display: flex; align-items: center; gap: 8px; padding: 11px 14px; background: rgba(240,80,80,0.08); border: 0.5px solid rgba(240,80,80,0.25); border-radius: 8px; font-size: 13px; color: #f07090; }
        .error-box svg { flex-shrink: 0; }
      `}</style>
    </>
  );
}
