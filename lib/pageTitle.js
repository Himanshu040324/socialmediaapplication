export const SITE_NAME = "sma";

// Titles of posts can have 300 characters. Browsers and search engines show far fewer.
const MAX_LENGTH = 100;

function shorten(text) {
  const characters = [...text];
  if (characters.length <= MAX_LENGTH) return text;

  return `${characters.slice(0, MAX_LENGTH - 1).join("").trimEnd()}…`;
}

// Text that a user wrote, for the `title` of a page. Next.js puts it into the template of
// the root layout with String.replace, which changes a "$" in the text unless it is doubled.
export function getUserTitle(text) {
  return shorten(text.replace(/\s+/g, " ").trim()).replaceAll("$", "$$$$");
}
