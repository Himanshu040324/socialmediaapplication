import { REPORT_REASONS } from "@/lib/reportReasons";
import { sanitizePostHtml } from "@/lib/sanitizeHtml";

// Post bodies are HTML and comments are plain text, so only one of `html` and
// `text` is set.
function toReportedItem(row) {
  const isPost = row.item_type === "post";

  return {
    type: row.item_type,
    id: row.item_id,
    postId: row.post_id,
    communityName: row.community_name,
    authorName: row.author_name,
    title: row.title,
    html: isPost && row.body ? sanitizePostHtml(row.body) : null,
    text: isPost ? null : row.body,
    imageUrl: row.image_url,
    linkUrl: row.link_url,
    state: row.item_state,
    reportCount: row.report_count,
    reasons: REPORT_REASONS.filter(({ value }) => row.reasons[value]).map(
      ({ value, label }) => ({ value, label, count: row.reasons[value] }),
    ),
    notes: row.notes,
  };
}

// The reported items that the signed-in user may review, most reported first. The
// database decides which ones those are. Pass a community to only get its reports.
export async function getOpenReports(supabase, communityId = null) {
  const { data, error } = await supabase.rpc("get_open_reports", {
    target_community: communityId,
  });

  if (error) throw new Error(`Could not load the reports: ${error.message}`);

  // `total` also counts the items after the first 50.
  return { items: data.map(toReportedItem), total: data[0]?.total_items ?? 0 };
}
