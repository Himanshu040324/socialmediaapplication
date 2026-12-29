"use client";

import { useState } from "react";
import PasswordField from "@/components/auth/PasswordField";

const STRENGTH_LABELS = ["", "Weak", "Fair", "Good", "Strong"];
const STRENGTH_COLORS = ["", "#e05555", "#e09955", "#9f94f0", "#5dcaa5"];

function getStrength(password) {
  let score = 0;
  if (password.length >= 8) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;
  return score;
}

// For choosing a password: typed twice, with a strength bar.
export default function NewPasswordFields({ label = "Password" }) {
  const [password, setPassword] = useState("");
  const strength = getStrength(password);

  return (
    <>
      <PasswordField
        name="password"
        label={label}
        mark={<circle cx="8" cy="10.5" r="1" fill="currentColor" />}
        autoComplete="new-password"
        placeholder="Min. 8 characters"
        onChange={(e) => setPassword(e.target.value)}
      >
        {password.length > 0 && (
          <div className="strength-wrap">
            <div className="strength-bars">
              {[1, 2, 3, 4].map((n) => (
                <div
                  key={n}
                  className="strength-bar"
                  style={{ background: n <= strength ? STRENGTH_COLORS[strength] : "var(--mv-border)" }}
                />
              ))}
            </div>
            <span className="strength-label" style={{ color: STRENGTH_COLORS[strength] }}>
              {STRENGTH_LABELS[strength]}
            </span>
          </div>
        )}
      </PasswordField>

      <PasswordField
        name="confirm"
        label="Confirm password"
        mark={<path d="M6 10.5l1.5 1.5 2.5-2.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />}
        autoComplete="new-password"
        placeholder="Repeat your password"
      />

      <style>{`
        .strength-wrap { display: flex; align-items: center; gap: 8px; margin-top: 2px; }
        .strength-bars { display: flex; gap: 4px; flex: 1; }
        .strength-bar { height: 3px; flex: 1; border-radius: 2px; transition: background 0.3s; }
        .strength-label { font-size: 11px; font-weight: 500; min-width: 36px; text-align: right; transition: color 0.3s; }
      `}</style>
    </>
  );
}
