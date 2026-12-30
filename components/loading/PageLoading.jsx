// When someone reloads a page or comes back to it, the browser goes to the old place while
// the boxes are still showing. So they have to be longer than the page can get, which is
// about 4900 px for the communities on a phone.
const BOXES = Array.from({ length: 32 }, (_, index) => index);

// The shapes that show while a page is loading. Pages with posts don't have this, because
// they can get longer than any number of boxes.
export default function PageLoading() {
  return (
    <div role="status" className="mx-auto max-w-3xl px-4 py-8">
      <span className="sr-only">Loading…</span>
      <div aria-hidden="true" className="animate-pulse space-y-3 motion-reduce:animate-none">
        <div className="mb-6 h-7 w-40 rounded-lg bg-mv-surface-2" />
        {BOXES.map((box) => (
          <div key={box} className="h-36 rounded-2xl border border-mv-border bg-mv-surface" />
        ))}
      </div>
    </div>
  );
}
