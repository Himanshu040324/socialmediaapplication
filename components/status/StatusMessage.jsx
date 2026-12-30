export const PRIMARY_ACTION =
  "rounded-[10px] bg-mv-primary px-4.5 py-2.5 text-[13px] font-semibold text-mv-text transition hover:opacity-90 aria-disabled:opacity-50";
export const SECONDARY_ACTION =
  "rounded-[10px] border border-mv-border px-4.5 py-2.5 text-[13px] font-semibold text-mv-accent transition-colors hover:border-mv-primary";

// Takes the place of a page that doesn't exist or couldn't be loaded. The children are what
// the user can do next, with the looks above. `headingRef` is for moving the focus there.
export default function StatusMessage({ icon: Icon, title, text, headingRef, children }) {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-20 text-center font-[family-name:Syne,sans-serif]">
      <Icon size={40} strokeWidth={1.2} className="mb-5 text-mv-accent" aria-hidden="true" />
      <h1
        ref={headingRef}
        tabIndex={-1}
        className="text-xl font-bold tracking-tight text-mv-text outline-none"
      >
        {title}
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-mv-muted">{text}</p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">{children}</div>
    </div>
  );
}
