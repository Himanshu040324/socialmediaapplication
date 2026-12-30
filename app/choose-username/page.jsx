import Link from "next/link";
import { redirect } from "next/navigation";
import { logoutAction } from "@/actions/logoutAction";
import AuthCard from "@/components/auth/AuthCard";
import ChooseUsernameForm from "@/components/auth/ChooseUsernameForm";
import { CHOOSE_USERNAME_PATH, getHomePath } from "@/lib/homePath";
import { createClient } from "@/utils/supabase/server";

export const metadata = { title: "Choose your username" };

// Google and GitHub accounts come here once, after their first sign-in.
export default async function ChooseUsernamePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const homePath = await getHomePath(supabase, user.id);
  if (homePath !== CHOOSE_USERNAME_PATH) redirect(homePath);

  return (
    <AuthCard
      title="Choose your username"
      subtitle="This is the name other people will see"
    >
      <ChooseUsernameForm />

      <form action={logoutAction} className="signup-text">
        Wrong account?{" "}
        <button type="submit" className="signup-link">Sign out</button>
        {" "}or{" "}
        <Link href="/delete-account" className="signup-link">delete it</Link>
      </form>
    </AuthCard>
  );
}
