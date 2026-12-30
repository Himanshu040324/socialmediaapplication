// The votes, bookmarks, comments, edits, deletions and blocks this browser tab has saved. The
// Back button shows a page that was loaded before them, so they are applied to it again.
const changes = [];

// `column` and `value` say which posts have changed.
function rememberChangeBy(column, value, apply) {
  changes.push({ column, value, time: Date.now(), apply });
}

function rememberChange(postId, apply) {
  rememberChangeBy("id", postId, apply);
}

// Also for comments. They have the same two columns, and ids of their own.
export function rememberVote(id, value) {
  rememberChange(id, (item) => ({
    ...item,
    score: item.score - item.userVote + value,
    userVote: value,
  }));
}

export function rememberBookmark(postId, isBookmarked) {
  rememberChange(postId, (post) => ({ ...post, isBookmarked }));
}

function rememberCommentCount(postId, change) {
  rememberChange(postId, (post) => ({
    ...post,
    commentCount: post.commentCount + change,
  }));
}

export function rememberComment(postId) {
  rememberCommentCount(postId, 1);
}

export function rememberCommentDeletion(postId) {
  rememberCommentCount(postId, -1);
}

export function rememberEdit(postId, snippet) {
  rememberChange(postId, (post) => ({ ...post, snippet }));
}

// Takes the post out of the list.
export function rememberDeletion(postId) {
  rememberChange(postId, () => null);
}

// Open lists that want to know right away when someone was blocked or unblocked.
const blockListeners = new Set();

// Returns a function that stops it.
export function watchBlocks(listener) {
  blockListeners.add(listener);
  return () => blockListeners.delete(listener);
}

// This changes every post by that person.
export function rememberBlock(personId, isBlocked) {
  rememberChangeBy("author_id", personId, (post) => ({
    ...post,
    author_is_blocked: isBlocked,
  }));
  blockListeners.forEach((listener) => listener());
}

// Notes when the posts arrived, by the clock of this browser.
export function markLoaded(posts) {
  const loadedAt = Date.now();
  return posts.map((post) => ({ ...post, loadedAt }));
}

// Brings posts up to date with everything that was saved after they arrived.
export function applyLaterChanges(posts) {
  const updated = posts.map((post) =>
    changes
      .filter(
        ({ column, value, time }) => post[column] === value && time >= post.loadedAt,
      )
      .reduce((current, { apply }) => current && apply(current), post),
  );
  return markLoaded(updated.filter(Boolean));
}

// When each post and comment arrived. The Back button shows a post page with the same
// objects again.
const arrivals = new WeakMap();

// A post or comment with what the user changed after it arrived.
export function bringUpToDate(item) {
  if (!arrivals.has(item)) arrivals.set(item, item.loadedAt ?? Date.now());

  const [current] = applyLaterChanges([{ ...item, loadedAt: arrivals.get(item) }]);
  return current ?? item;
}
