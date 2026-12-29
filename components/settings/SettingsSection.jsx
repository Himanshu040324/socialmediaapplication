// One part of the settings page.
export default function SettingsSection({ title, children }) {
  return (
    <section className="rounded-2xl border border-mv-border bg-mv-surface p-5">
      <h2 className="mb-3 text-sm font-bold text-mv-text">{title}</h2>
      {children}
    </section>
  );
}
