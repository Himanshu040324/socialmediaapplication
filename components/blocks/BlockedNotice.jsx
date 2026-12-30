import UnblockButton from "@/components/blocks/UnblockButton";

// Says that the user has blocked `person`, who has an `id` and a `name`. The children say
// what that means on this page.
export default function BlockedNotice({ person, children }) {
  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-mv-border bg-mv-surface px-4 py-3">
      <div className="min-w-0">
        <p className="text-sm font-semibold text-mv-text wrap-anywhere">
          You blocked u/{person.name}
        </p>
        <p className="mt-1 text-xs text-mv-muted">{children}</p>
      </div>
      <UnblockButton person={person} />
    </div>
  );
}
