import { cookies } from "next/headers";
import { BANNED_PATH, CHOOSE_USERNAME_PATH, getHomePath } from "@/lib/homePath";
import { isUuid } from "@/lib/validation";

// People who open the link to a post have to sign in first. This cookie keeps the id of the
// post until then, also while they are at Google or GitHub, or create an account. It holds
// no address, so it can't send anyone to another website.
const COOKIE_NAME = "post_after_sign_in";
const MAX_AGE_SECONDS = 30 * 60;

const POST_PATH = /^\/post\/([^/]+)\/?$/;

// For proxy.js, when it sends a visitor to the login page with `response`.
export function rememberPost(request, response) {
  // Next.js also loads pages in the background, which nobody has opened.
  if (request.headers.get("sec-fetch-dest") === "empty") return;

  const postId = request.nextUrl.pathname.match(POST_PATH)?.[1];
  if (!isUuid(postId)) return;

  response.cookies.set({
    name: COOKIE_NAME,
    value: postId,
    maxAge: MAX_AGE_SECONDS,
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    // They can come back from another website, and "strict" would hide the cookie then.
    sameSite: "lax",
  });
}

async function takePostId() {
  const cookieStore = await cookies();
  const postId = cookieStore.get(COOKIE_NAME)?.value;
  if (postId) cookieStore.delete(COOKIE_NAME);

  return isUuid(postId) ? postId : null;
}

// Where people go right after signing in: to the post they wanted to see, or to their usual
// first page.
export async function getPathAfterSignIn(supabase, userId) {
  const homePath = await getHomePath(supabase, userId);

  // They can't open a post yet, so it waits.
  if (homePath === BANNED_PATH || homePath === CHOOSE_USERNAME_PATH) return homePath;

  const postId = await takePostId();
  return postId ? `/post/${postId}` : homePath;
}
