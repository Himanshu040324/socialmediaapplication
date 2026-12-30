import assert from "node:assert/strict";
import { test } from "node:test";
import { getCommentHref, getIdsAbove, parseLinkedComment } from "@/lib/commentLink";
import { getCommunitiesHref, parseCommunitySort } from "@/lib/communityView";
import { getFeedHref, parseFeedView } from "@/lib/feedView";
import { getNotificationHref, parseNotificationView } from "@/lib/notificationView";
import { getUserTitle } from "@/lib/pageTitle";

const ID = "3f2b1c4d-0000-4000-8000-00000000000a";

test("anything unknown in an address falls back to the usual page", () => {
  const usual = { sort: "hot", filter: "all", flair: null };

  assert.deepEqual(parseFeedView({}), usual);
  assert.deepEqual(parseFeedView({ sort: "<b>", filter: ["joined"], flair: "x" }), usual);
  assert.deepEqual(parseFeedView({ sort: "top", filter: "joined", flair: ID }), {
    sort: "top",
    filter: "joined",
    flair: ID,
  });

  assert.equal(parseCommunitySort("new"), "new");
  assert.equal(parseCommunitySort(["new", "top"]), "name");
  assert.equal(parseNotificationView("unread"), "unread");
  assert.equal(parseNotificationView("toString"), "all");
  assert.equal(parseLinkedComment({ comment: `${ID}"` }), null);
});

test("an address leaves out what is usual", () => {
  assert.equal(getFeedHref("/feed", { sort: "hot", filter: "all", flair: null }), "/feed");
  assert.equal(
    getFeedHref("/c/garden", { sort: "top", filter: "all", flair: ID }),
    `/c/garden?sort=top&flair=${ID}`,
  );
  assert.equal(getCommunitiesHref("name"), "/communities");
});

test("a notification opens the comment, post or community it is about", () => {
  assert.equal(
    getNotificationHref({ post_id: "p", comment_id: "c" }),
    "/post/p?comment=c#comment-c",
  );
  assert.equal(getNotificationHref({ post_id: "p", comment_id: null }), "/post/p");
  assert.equal(getNotificationHref({ community_name: "garden" }), "/c/garden");
  assert.equal(getNotificationHref({}), "/notifications");
  assert.equal(getCommentHref("p", "c"), "/post/p?comment=c#comment-c");
});

test("a link to a reply opens every comment above it", () => {
  const comments = [
    { id: "a", parent_comment_id: null },
    { id: "b", parent_comment_id: "a" },
    { id: "c", parent_comment_id: "b" },
    { id: "d", parent_comment_id: "a" },
  ];

  assert.deepEqual([...getIdsAbove(comments, "c")], ["b", "a"]);
  assert.deepEqual([...getIdsAbove(comments, "a")], []);
  assert.deepEqual([...getIdsAbove(comments, "gone")], []);
});

test("the title of a page stays short and on one line", () => {
  assert.equal(getUserTitle(" Red\n  tomatoes "), "Red tomatoes");

  const long = getUserTitle("🍅".repeat(300));
  assert.equal([...long].length, 100);
  assert.ok(long.endsWith("🍅…"));
});
