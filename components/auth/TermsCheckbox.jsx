import Link from "next/link";

// Opens in a new tab, so that people keep what they already typed in the form.
function NewTabLink({ href, children }) {
  return (
    <Link href={href} target="_blank" rel="noopener" className="terms-link">
      {children}
      <span className="sr-only"> (opens in a new tab)</span>
    </Link>
  );
}

export default function TermsCheckbox() {
  return (
    <>
      <label className="terms-row">
        <input type="checkbox" name="terms" className="terms-checkbox" required />
        <span className="terms-text">
          I agree to the{" "}
          <NewTabLink href="/terms">Terms of Service</NewTabLink>
          {" "}and{" "}
          <NewTabLink href="/privacy">Privacy Policy</NewTabLink>
        </span>
      </label>
      <style>{`
        .terms-row { display: flex; align-items: flex-start; gap: 10px; cursor: pointer; }
        .terms-checkbox { width: 15px; height: 15px; margin-top: 1px; accent-color: var(--mv-primary); flex-shrink: 0; cursor: pointer; }
        .terms-text { font-size: 12px; color: var(--mv-muted); line-height: 1.5; }
        .terms-link { color: var(--mv-accent); text-decoration: none; }
        .terms-link:hover { color: var(--mv-text); }
      `}</style>
    </>
  );
}
