import { cookies } from "next/headers";

export const INVALID_LINK_PATH = "/forgot-password?error=invalid_link";

const PRIVATE_COOKIE = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
};

// After asking for a link, a browser has to wait before it can ask again, for any
// account. Someone could delete this cookie, but Supabase also refuses to email
// the same account twice within its own time limit. The settings page can ask too, so
// the cookie isn't limited to one page.
const LINK_SENT_COOKIE = "reset_link_sent_at";
const RESEND_WAIT_SECONDS = 60;

// Seconds until this browser can ask for another link, or 0.
export async function getResendWait() {
  const sentAt = Number((await cookies()).get(LINK_SENT_COOKIE)?.value);
  if (!sentAt) return 0;

  const secondsPassed = Math.floor((Date.now() - sentAt) / 1000);
  return Math.min(Math.max(RESEND_WAIT_SECONDS - secondsPassed, 0), RESEND_WAIT_SECONDS);
}

// Returns how long the wait is.
export async function startResendWait() {
  (await cookies()).set({
    ...PRIVATE_COOKIE,
    name: LINK_SENT_COOKIE,
    value: String(Date.now()),
    maxAge: RESEND_WAIT_SECONDS,
    sameSite: "lax",
  });
  return RESEND_WAIT_SECONDS;
}

// A link only works once, but Supabase can still refuse the new password after
// that. This cookie remembers the link this browser has used and whose it was, so
// the person can try another password without a new email.
const USED_LINK_COOKIE = "used_reset_link";
const USED_LINK_COOKIE_PATH = "/reset-password";
const USED_LINK_MAX_AGE_SECONDS = 15 * 60;

function getUsedLinkValue(userId, tokenHash) {
  return `${userId}:${tokenHash}`;
}

async function isLinkAlreadyOpen(supabase, tokenHash) {
  const usedLink = (await cookies()).get(USED_LINK_COOKIE)?.value;
  if (!usedLink) return false;

  const {
    data: { user },
  } = await supabase.auth.getUser();

  return Boolean(user) && usedLink === getUsedLinkValue(user.id, tokenHash);
}

// Signs the person in with the link from the email. Returns Supabase's error, or
// null when it worked.
export async function openResetLink(supabase, tokenHash) {
  if (await isLinkAlreadyOpen(supabase, tokenHash)) return null;

  const { data, error } = await supabase.auth.verifyOtp({
    type: "recovery",
    token_hash: tokenHash,
  });
  if (error) return error;

  (await cookies()).set({
    ...PRIVATE_COOKIE,
    name: USED_LINK_COOKIE,
    value: getUsedLinkValue(data.user.id, tokenHash),
    path: USED_LINK_COOKIE_PATH,
    maxAge: USED_LINK_MAX_AGE_SECONDS,
    sameSite: "strict",
  });
  return null;
}

// Call it once the password is saved, so the link really stops working.
export async function closeResetLink() {
  (await cookies()).delete({
    name: USED_LINK_COOKIE,
    path: USED_LINK_COOKIE_PATH,
  });
}
