import { redirect } from "next/navigation";
import { logoutAction } from "@/actions/logoutAction";
import AuthCard from "@/components/auth/AuthCard";
import { BANNED_PATH, getHomePath } from "@/lib/homePath";
import { createClient } from "@/utils/supabase/server";

// The only page a banned account can open.
export default async function BannedPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const homePath = await getHomePath(supabase, user.id);
  if (homePath !== BANNED_PATH) redirect(homePath);

  return (
    <AuthCard
      title="Your account is banned"
      subtitle="An admin has banned this account, so you can't use the app with it."
    >
      <form action={logoutAction} className="signup-text">
        Have another account?{" "}
        <button type="submit" className="signup-link">Sign out</button>
      </form>
    </AuthCard>
  );
}
