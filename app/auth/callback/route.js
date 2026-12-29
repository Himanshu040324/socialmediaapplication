import { redirect } from "next/navigation";
import { createClient } from "@/utils/supabase/server";
import { getHomePath } from "@/lib/homePath";

// Google and GitHub sign-ins come back here with a one-time code.
export async function GET(request) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");

  if (!code) {
    if (searchParams.get("error") === "access_denied") {
      redirect("/login?error=oauth_cancelled");
    }
    console.error("OAuth sign-in failed:", searchParams.get("error_description"));
    redirect("/login?error=oauth_failed");
  }

  const supabase = await createClient();
  const { data, error } = await supabase.auth.exchangeCodeForSession(code);

  if (error) {
    console.error("OAuth sign-in failed:", error.message);
    redirect("/login?error=oauth_failed");
  }

  redirect(await getHomePath(supabase, data.user.id));
}
