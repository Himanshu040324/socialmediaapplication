import sanitizeHtml from "sanitize-html";

// Checked against the start of the link, so relative links don't pass either.
const SAFE_LINK = /^(https?:\/\/|mailto:)/i;

// Everything the post editor can produce. When you add a feature to
// RichTextEditor.jsx, add its tags here too, or posts will show without them.
const POST_RULES = {
  allowedTags: [
    "p", "br", "hr", "h1", "h2",
    "strong", "em", "u", "s",
    "ul", "ol", "li",
    "blockquote", "pre", "code",
    "a",
  ],
  // `class` is left out on purpose: with Tailwind's classes, a post could
  // stretch a link over the whole page.
  allowedAttributes: {
    a: ["href", "target", "rel"],
    ol: ["start"],
  },
  allowedSchemes: ["http", "https", "mailto"],
  transformTags: {
    a: sanitizeHtml.simpleTransform("a", {
      target: "_blank",
      rel: "noopener noreferrer nofollow",
    }),
  },
  // Removes the link but keeps its text.
  exclusiveFilter: ({ tag, attribs }) =>
    tag === "a" && !SAFE_LINK.test(attribs.href ?? "") ? "excludeTag" : false,
};

// Posts can be saved without going through the editor, so their HTML can't be
// trusted. Use this every time a post's body is shown as HTML.
export function sanitizePostHtml(html) {
  return sanitizeHtml(html, POST_RULES);
}
