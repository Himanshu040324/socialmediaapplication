import Link from "next/link";

const LINK = "underline-offset-2 hover:text-mv-text hover:underline";

export default function LegalLinks({ className = "" }) {
  return (
    <nav
      aria-label="Terms and privacy"
      className={`flex items-center gap-2 text-xs text-mv-muted ${className}`}
    >
      <Link href="/terms" className={LINK}>Terms</Link>
      <span aria-hidden="true">·</span>
      <Link href="/privacy" className={LINK}>Privacy</Link>
    </nav>
  );
}
