import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getPathAfterSignIn } from "@/lib/afterSignIn";
import { finishSigningInAgain } from "@/lib/signInAgain";

// Google and GitHub sign-ins come back here with a one-time code.
export async function GET(request) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const returningUserId = await finishSigningInAgain();
  const startPath = returningUserId ? "/delete-account" : "/login";

  if (!code) {
    if (searchParams.get("error") === "access_denied") {
      redirect(`${startPath}?error=oauth_cancelled`);
    }
    console.error("OAuth sign-in failed:", searchParams.get("error_description"));
    redirect(`${startPath}?error=oauth_failed`);
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("OAuth sign-in failed:", error.message);
    redirect(`${startPath}?error=oauth_failed`);
  }

  // If they chose another account at Google or GitHub, this is an ordinary sign-in.
  if (data.user.id === returningUserId) redirect("/delete-account");

  redirect(await getPathAfterSignIn(supabase, data.user.id));
}
