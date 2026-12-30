import { isUuid } from "@/lib/validation";

// The id that a comment has on its post's page.
export function getCommentAnchor(commentId) {
  return `comment-${commentId}`;
}

// The address of a comment. The part after # makes the browser go to it. `comment` says
// the same to the server, which never gets the part after #. So the page is loaded again
// when it is already open but older than the comment.
export function getCommentHref(postId, commentId) {
  return `/post/${postId}?comment=${commentId}#${getCommentAnchor(commentId)}`;
}

// Goes to the comment of `link`, an <a>, when its address is already the current one. Next.js
// only does it when the address changes.
export function scrollToOpenComment(link) {
  if (link.href !== window.location.href) return;
  document.getElementById(link.hash.slice(1))?.scrollIntoView();
}

// The id of the comment that the address of a post's page is about, or null.
export function parseLinkedComment({ comment }) {
  return isUuid(comment) ? comment : null;
}

// The ids of the comments that the linked one is a reply to, directly or further up.
export function getIdsAbove(comments, commentId) {
  const parents = new Map(comments.map((c) => [c.id, c.parent_comment_id]));
  const ids = new Set();

  for (let id = parents.get(commentId); id && !ids.has(id); id = parents.get(id)) {
    ids.add(id);
  }
  return ids;
}
