// Extra props go to the input. Use it inside AuthCard, which has the field styles.
export default function UsernameField({ hint, ...inputProps }) {
  return (
    <div className="field">
      <label htmlFor="username" className="field-label">Username</label>
      <div className="input-wrap">
        <svg className="input-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
          <circle cx="8" cy="5" r="3" stroke="currentColor" strokeWidth="1.2" />
          <path d="M2 14c0-3.314 2.686-5 6-5s6 1.686 6 5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
        <input
          id="username" name="username" type="text"
          autoComplete="username" placeholder="yourhandle"
          className="input" required
          aria-describedby={hint ? "username-hint" : undefined}
          {...inputProps}
        />
      </div>
      {hint && <p id="username-hint" className="field-hint">{hint}</p>}
    </div>
  );
}
