"use client";

import { useState } from "react";

// A password input with a button to show what was typed. `mark` is the drawing on
// the lock, `children` go below the input, and extra props go to the input. It needs
// the styles from FieldStyles, which AuthCard has built in.
export default function PasswordField({
  name,
  id = name,
  label,
  mark,
  children,
  ...inputProps
}) {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="input-wrap">
        <svg className="input-icon" width="16" height="16" viewBox="0 0 16 16" fill="none">
          <rect x="3" y="7" width="10" height="7" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
          <path d="M5 7V5a3 3 0 016 0v2" stroke="currentColor" strokeWidth="1.2" />
          {mark}
        </svg>
        <input
          id={id} name={name}
          type={isVisible ? "text" : "password"}
          className="input" required
          {...inputProps}
        />
        <button
          type="button"
          className="eye-btn"
          onClick={() => setIsVisible((visible) => !visible)}
          aria-label={isVisible ? "Hide password" : "Show password"}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" fill="none">
            <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" stroke="currentColor" strokeWidth="1.2" />
            <circle cx="8" cy="8" r="2" stroke="currentColor" strokeWidth="1.2" />
            {isVisible && (
              <line x1="2" y1="2" x2="14" y2="14" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
            )}
          </svg>
        </button>
      </div>
      {children}
    </div>
  );
}
