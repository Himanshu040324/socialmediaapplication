// The text of some HTML, without its tags. It is only safe as text.
export function getTextFromHtml(html) {
  return html
    .replace(/<[^>]*>|&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}
