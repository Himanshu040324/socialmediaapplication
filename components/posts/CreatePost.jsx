import Link from "next/link";
import ReloadButton from "@/components/ReloadButton";
import ReloadAfterJoining from "@/components/communities/ReloadAfterJoining";
import SubmitPostClient from "@/components/SubmitPostClient";

const ACTION_CLASS =
  "inline-block mt-4 text-xs text-mv-accent border border-mv-border hover:border-mv-primary px-4 py-2 rounded-xl transition-colors aria-disabled:opacity-50";

// Takes the place of the form when there is no community to choose.
function Notice({ title, text, children }) {
  return (
    <div className="max-w-2xl mx-auto px-4 py-8 font-sans">
      <h1 className="text-base font-bold text-mv-text tracking-tight mb-6">
        Create a post
      </h1>
      <div className="bg-mv-surface border border-mv-border rounded-2xl px-5 py-16 text-center">
        <p className="text-sm text-mv-muted font-medium">{title}</p>
        <p className="text-xs text-mv-dim mt-1">{text}</p>
        {children}
      </div>
    </div>
  );
}

// `communities` are the ones the user may post in, or null when they couldn't be
// loaded. The other props are for the form.
export default function CreatePost({ communities, ...formProps }) {
  if (!communities) {
    return (
      <Notice
        title="Could not load your communities"
        text="Check your connection and try again."
      >
        <ReloadButton className={ACTION_CLASS}>Try again</ReloadButton>
      </Notice>
    );
  }

  if (communities.length === 0) {
    return (
      <Notice
        title="You haven't joined any communities yet"
        text="Every post belongs to a community. Join one first, then come back to post."
      >
        <Link href="/communities" className={ACTION_CLASS}>
          Browse communities
        </Link>
        <ReloadAfterJoining pageData={communities} />
      </Notice>
    );
  }

  return <SubmitPostClient communities={communities} {...formProps} />;
}
