// Extra props go to the input. The page needs FieldStyles or AuthCard.
export default function EmailField({ id = "email", label = "Email", ...inputProps }) {
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="input-wrap">
        <svg className="input-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
          <rect x="1" y="3" width="14" height="10" rx="2" stroke="currentColor" strokeWidth="1.2" />
          <path d="M1 5.5L8 9.5L15 5.5" stroke="currentColor" strokeWidth="1.2" />
        </svg>
        <input
          id={id} name="email" type="email"
          autoComplete="email" placeholder="you@example.com"
          className="input" required
          {...inputProps}
        />
      </div>
    </div>
  );
}
