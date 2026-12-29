// Fixed instead of random, so the server and the browser draw the same dots.
const PARTICLES = Array.from({ length: 20 }, (_, i) => ({
  left: `${(i * 37 + 9) % 100}%`,
  top: `${(i * 61 + 17) % 100}%`,
  animationDelay: `${(i * 3) % 8}s`,
  animationDuration: `${6 + ((i * 5) % 7)}s`,
  width: `${1 + (i % 3)}px`,
  height: `${1 + (i % 3)}px`,
  opacity: (15 + (i % 5) * 6) / 100,
}));

// The full-page card for account forms, with the field styles those forms share.
export default function AuthCard({ title, subtitle, children }) {
  return (
    <div className="login-root">
      <div className="bg-grid" aria-hidden="true" />
      <div className="bg-orb orb-1" aria-hidden="true" />
      <div className="bg-orb orb-2" aria-hidden="true" />

      {PARTICLES.map((style, i) => (
        <span key={i} className="particle" style={style} aria-hidden="true" />
      ))}

      <main className="login-card">
        {/* Logo */}
        <div className="logo-block">
          <div className="logo-mark">
            <svg width="28" height="28" viewBox="0 0 28 28" fill="none">
              <polygon points="14,2 26,9 26,19 14,26 2,19 2,9" fill="none" stroke="var(--mv-primary)" strokeWidth="1.5" />
              <polygon points="14,7 21,11 21,17 14,21 7,17 7,11" fill="var(--mv-primary)" opacity="0.25" />
              <circle cx="14" cy="14" r="3" fill="var(--mv-accent)" />
            </svg>
          </div>
          <span className="logo-text">sma</span>
        </div>

        <div className="heading-block">
          <h1 className="heading">{title}</h1>
          <p className="subheading">{subtitle}</p>
        </div>

        {children}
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
        .particle { position: absolute; border-radius: 50%; background: var(--mv-accent); animation: float linear infinite; pointer-events: none; }
        @keyframes float { 0% { transform: translateY(0) scale(1); opacity: 0; } 10% { opacity: 1; } 90% { opacity: 1; } 100% { transform: translateY(-80px) scale(0.5); opacity: 0; } }
        .login-card {
          position: relative; z-index: 10; width: 100%; max-width: 420px;
          background: var(--mv-surface); border: 0.5px solid var(--mv-border);
          border-radius: 20px; padding: 36px 36px 32px;
          animation: card-in 0.6s cubic-bezier(0.16,1,0.3,1) both;
        }
        @keyframes card-in { from { opacity:0; transform: translateY(24px) scale(0.97); } to { opacity:1; transform: translateY(0) scale(1); } }
        .logo-block { display: flex; align-items: center; gap: 10px; margin-bottom: 28px; animation: fade-up 0.5s 0.1s cubic-bezier(0.16,1,0.3,1) both; }
        .logo-mark { display: flex; align-items: center; justify-content: center; }
        .logo-text { font-size: 22px; font-weight: 700; letter-spacing: 0.12em; text-transform: lowercase; color: var(--mv-text); }
        .heading-block { margin-bottom: 24px; animation: fade-up 0.5s 0.15s cubic-bezier(0.16,1,0.3,1) both; }
        .heading { font-size: 26px; font-weight: 700; color: var(--mv-text); margin: 0 0 6px; letter-spacing: -0.02em; }
        .subheading { font-size: 14px; color: var(--mv-muted); margin: 0; font-weight: 400; }
        .form { display: flex; flex-direction: column; gap: 16px; animation: fade-up 0.5s 0.2s cubic-bezier(0.16,1,0.3,1) both; }
        .field { display: flex; flex-direction: column; gap: 7px; }
        .field-label { font-size: 11px; font-weight: 500; color: var(--mv-muted); letter-spacing: 0.06em; text-transform: uppercase; }
        .field-hint { font-size: 12px; color: var(--mv-muted); margin: 0; line-height: 1.5; }
        .input-wrap { position: relative; display: flex; align-items: center; }
        .input-icon { position: absolute; left: 14px; color: var(--mv-dim); pointer-events: none; flex-shrink: 0; }
        .input {
          width: 100%; height: 44px; background: var(--mv-surface-2);
          border: 0.5px solid var(--mv-border); border-radius: 10px;
          padding: 0 44px 0 42px; font-size: 14px; color: var(--mv-text);
          font-family: 'Syne', sans-serif; outline: none;
          transition: border-color 0.2s, background 0.2s;
        }
        .input::placeholder { color: var(--mv-dim); }
        .input:focus { border-color: var(--mv-primary); background: #1a1a30; }
        .eye-btn { position: absolute; right: 14px; background: none; border: none; cursor: pointer; color: var(--mv-dim); padding: 0; display: flex; align-items: center; transition: color 0.15s; }
        .eye-btn:hover { color: var(--mv-muted); }
        .signup-text { text-align: center; font-size: 13px; color: var(--mv-muted); margin: 20px 0 0; animation: fade-up 0.5s 0.35s cubic-bezier(0.16,1,0.3,1) both; }
        .signup-link { color: var(--mv-accent); text-decoration: none; font-weight: 500; cursor: pointer; }
        .signup-link:hover { color: var(--mv-text); }
        @keyframes fade-up { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: translateY(0); } }
        @media (max-width: 480px) { .login-card { padding: 32px 24px; } .heading { font-size: 22px; } }
      `}</style>
    </div>
  );
}
