// The votes, comments, edits and deletions this browser tab has saved. The Back
// button shows a list that was loaded before them, so they are applied to it again.
const changes = [];

function rememberChange(postId, apply) {
  changes.push({ postId, time: Date.now(), apply });
}

export function rememberVote(postId, value) {
  rememberChange(postId, (post) => ({
    ...post,
    score: post.score - post.userVote + value,
    userVote: value,
  }));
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

// Notes when the posts arrived, by the clock of this browser.
export function markLoaded(posts) {
  const loadedAt = Date.now();
  return posts.map((post) => ({ ...post, loadedAt }));
}

// Brings posts up to date with everything that was saved after they arrived.
export function applyLaterChanges(posts) {
  const updated = posts.map((post) =>
    changes
      .filter(({ postId, time }) => postId === post.id && time >= post.loadedAt)
      .reduce((current, { apply }) => current && apply(current), post),
  );
  return markLoaded(updated.filter(Boolean));
}
