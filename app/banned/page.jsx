import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/actions/logoutAction";
import AuthCard from "@/components/auth/AuthCard";
import LegalLinks from "@/components/legal/LegalLinks";
import { BANNED_PATH, getHomePath } from "@/lib/homePath";
import { createClient } from "@/utils/supabase/server";

export const metadata = { title: "Your account is banned" };

// The only page a banned account can open, apart from the terms and the privacy policy.
export default async function BannedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const homePath = await getHomePath(supabase, user.id);
  if (homePath !== BANNED_PATH) redirect(homePath);

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("ban_reason")
    .eq("id", user.id)
    .maybeSingle();

  // The page still makes sense without the reason.
  if (error) console.error("Could not load the ban reason:", error.message);

  return (
    <AuthCard
      title="Your account is banned"
      subtitle="An admin has banned this account, so you can't use the app with it."
    >
      {profile?.ban_reason && (
        <p className="signup-text">Reason: {profile.ban_reason}</p>
      )}

      <form action={logoutAction} className="signup-text">
        Have another account?{" "}
        <button type="submit" className="signup-link">Sign out</button>
      </form>

      <p className="signup-text">
        Don&apos;t want this account any more?{" "}
        <Link href="/delete-account" className="signup-link">Delete it</Link>
      </p>

      <LegalLinks className="mt-5 justify-center" />
    </AuthCard>
  );
}
