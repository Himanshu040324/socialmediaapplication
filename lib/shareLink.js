// The errors when people close the share window, or press the button again while it is open.
const NOT_FAILED = new Set(["AbortError", "InvalidStateError"]);

// Opens the share window of the phone or computer. Returns whether that worked.
async function openShareWindow({ title, url }) {
  if (!navigator.share) return false;

  try {
    await navigator.share({ title, url });
    return true;
  } catch (error) {
    return NOT_FAILED.has(error.name);
  }
}

// `navigator.clipboard` is missing on pages without https, which also ends up as "not copied".
async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}

// Shares a link, or copies it where there is no share window. Returns "shared", "copied", or
// "failed" when the browser allows neither.
export async function shareLink(link) {
  if (await openShareWindow(link)) return "shared";
  return (await copyText(link.url)) ? "copied" : "failed";
}
