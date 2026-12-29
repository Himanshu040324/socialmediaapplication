import { cookies } from "next/headers";

export const INVALID_LINK_PATH = "/forgot-password?error=invalid_link";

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
    name: USED_LINK_COOKIE,
    value: getUsedLinkValue(data.user.id, tokenHash),
    path: USED_LINK_COOKIE_PATH,
    maxAge: USED_LINK_MAX_AGE_SECONDS,
    httpOnly: true,
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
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
