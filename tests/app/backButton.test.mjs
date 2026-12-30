// The Back button shows a page as it was loaded before. These two files bring it up to date
// with what the person has done since then.
import assert from "node:assert/strict";
import { test } from "node:test";
import {
  applyLaterChanges as applyToMembership,
  changeMembership,
  isOutdated,
  noteArrival,
  rememberMembership,
} from "@/lib/membershipChanges";
import {
  applyLaterChanges,
  bringUpToDate,
  markLoaded,
  rememberBlock,
  rememberBookmark,
  rememberComment,
  rememberDeletion,
  rememberEdit,
  rememberVote,
} from "@/lib/postChanges";

// What was done in one test is still remembered in the next one, so each has its own post.
function loadPost(id) {
  const [post] = markLoaded([
    { id, author_id: `author of ${id}`, score: 5, userVote: 0, commentCount: 2, snippet: "Old" },
  ]);
  return post;
}

test("a post shows the last vote once, also after switching and undoing it", () => {
  const post = loadPost("voted");

  rememberVote("voted", 1);
  assert.equal(applyLaterChanges([post])[0].score, 6);

  rememberVote("voted", -1);
  const [switched] = applyLaterChanges([post]);
  assert.equal(switched.score, 4);
  assert.equal(switched.userVote, -1);

  rememberVote("voted", 0);
  assert.equal(applyLaterChanges([post])[0].score, 5);
});

test("a post shows a new comment, an edit, a bookmark and a block", () => {
  const post = loadPost("changed");

  rememberComment("changed");
  rememberEdit("changed", "New");
  rememberBookmark("changed", true);
  rememberBlock("author of changed", true);

  const [current] = applyLaterChanges([post]);
  assert.equal(current.commentCount, 3);
  assert.equal(current.snippet, "New");
  assert.equal(current.isBookmarked, true);
  assert.equal(current.author_is_blocked, true);
});

test("a deleted post leaves the list, and other posts stay as they are", () => {
  const posts = [loadPost("deleted"), loadPost("untouched")];

  rememberDeletion("deleted");
  const current = applyLaterChanges(posts);
  assert.deepEqual(
    current.map(({ id, score }) => [id, score]),
    [["untouched", 5]],
  );
});

test("a change isn't added to a post that was loaded after it", (t) => {
  t.mock.timers.enable({ apis: ["Date"], now: 1000 });
  rememberVote("loaded later", 1);

  t.mock.timers.setTime(2000);
  assert.equal(applyLaterChanges([loadPost("loaded later")])[0].score, 5);
});

test("the page of a post counts a vote once, however often it is shown", () => {
  const post = loadPost("open");

  assert.equal(bringUpToDate(post).score, 5);
  rememberVote("open", 1);
  assert.equal(bringUpToDate(post).score, 6);
  assert.equal(bringUpToDate(post).score, 6);
});

test("a community shows whether the person has joined or left since", () => {
  const page = { isMember: false, memberCount: 3 };
  noteArrival(page);
  assert.equal(isOutdated(page), false);

  rememberMembership("garden", true);
  assert.equal(isOutdated(page), true);
  assert.deepEqual(applyToMembership("garden", page), { isMember: true, memberCount: 4 });
  assert.deepEqual(applyToMembership("kitchen", page), page);

  rememberMembership("garden", false);
  assert.deepEqual(applyToMembership("garden", page), page);
});

test("joining twice counts once", () => {
  const joined = changeMembership({ isMember: false, memberCount: 3 }, true);
  assert.deepEqual(changeMembership(joined, true), { isMember: true, memberCount: 4 });
});
