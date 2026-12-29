import Link from "next/link";

export default function TermsCheckbox() {
  return (
    <>
      <label className="terms-row">
        <input type="checkbox" name="terms" className="terms-checkbox" required />
        <span className="terms-text">
          I agree to the{" "}
          <Link href="/terms" className="terms-link">Terms of Service</Link>
          {" "}and{" "}
          <Link href="/privacy" className="terms-link">Privacy Policy</Link>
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
