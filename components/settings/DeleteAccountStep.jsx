import Link from "next/link";
import ReloadButton from "@/components/ReloadButton";
import DeleteAccountForm from "@/components/settings/DeleteAccountForm";
import SignInAgain from "@/components/settings/SignInAgain";
import { hasPassword } from "@/lib/currentPassword";
import { getLinkedProviders, hasSignedInRecently } from "@/lib/signInAgain";
import { createClient } from "@/utils/supabase/server";

const LINK = "text-mv-accent underline underline-offset-2 hover:text-mv-text";

// Only these codes are shown, never text taken from the address bar.
const SIGN_IN_ERRORS = new Map([
  ["too_long_ago", "You signed in more than 10 minutes ago. Please do it again."],
  ["oauth_cancelled", "Signing in was cancelled."],
  ["oauth_failed", "Could not sign you in. Please try again."],
]);

// What someone has to do next to delete their account.
export default async function DeleteAccountStep({ user, errorCode }) {
  const supabase = await createClient();
  const [needsPassword, lastAdmin] = await Promise.all([
    hasPassword(supabase),
    supabase.rpc("is_last_admin"),
  ]);

  if (needsPassword === null || lastAdmin.error) {
    if (lastAdmin.error) {
      console.error("Could not check the admins:", lastAdmin.error.message);
    }
    return (
      <p className="text-[13px] text-mv-muted">
        Could not check your account.{" "}
        <ReloadButton className={`${LINK} aria-disabled:opacity-50`}>Try again</ReloadButton>
      </p>
    );
  }

  if (lastAdmin.data) {
    return (
      <p className="text-[13px] text-mv-text">
        You are the only admin, and sma can&apos;t do without one. Your account can only be
        deleted when there is another admin.
      </p>
    );
  }

  if (needsPassword || (await hasSignedInRecently(supabase))) {
    return <DeleteAccountForm email={user.email} needsPassword={needsPassword} />;
  }

  const providers = getLinkedProviders(user);
  if (providers.length > 0) {
    return <SignInAgain providers={providers} initialError={SIGN_IN_ERRORS.get(errorCode)} />;
  }
  return (
    <p className="text-[13px] text-mv-text">
      Your account needs a password first.{" "}
      <Link href="/forgot-password" className={LINK}>Choose one</Link>, then come back.
    </p>
  );
}
