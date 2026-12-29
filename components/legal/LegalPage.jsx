import Link from "next/link";
import LegalLinks from "@/components/legal/LegalLinks";

// `updatedOn` looks like "2026-12-30". The time zone keeps it on that day everywhere.
function formatDate(updatedOn) {
  return new Date(updatedOn).toLocaleDateString("en-US", {
    dateStyle: "long",
    timeZone: "UTC",
  });
}

// The frame around the terms and the privacy policy. Everyone can open those,
// signed in or not, so it has no navigation bar or sidebar.
export default function LegalPage({ title, updatedOn, children }) {
  return (
    <div
      className="mx-auto w-full max-w-2xl px-5 py-10"
      style={{ fontFamily: "Syne, sans-serif" }}
    >
      <header className="mb-8">
        <Link
          href="/"
          className="text-xl font-bold tracking-widest text-mv-accent hover:text-mv-text"
        >
          sma
        </Link>
      </header>

      <main>
        <h1 className="text-3xl font-bold text-mv-text">{title}</h1>
        <p className="mt-2 text-xs text-mv-muted">
          Last updated: <time dateTime={updatedOn}>{formatDate(updatedOn)}</time>
        </p>

        <div className="rich-text-content mt-6 [&_a]:text-mv-accent [&_a]:underline [&_a]:underline-offset-2 [&_a:hover]:text-mv-text [&_h2]:mt-8!">
          {children}
        </div>
      </main>

      <footer className="mt-10 border-t border-mv-border pt-5">
        <LegalLinks />
      </footer>
    </div>
  );
}
