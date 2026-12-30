import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import ConfirmEmailForm from "@/components/auth/ConfirmEmailForm";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Confirm your email address | sma" };

// The emails about a new address link here with ?token_hash=... That address is set in the
// "Change email address" template in the Supabase dashboard. Opening the page must not
// use the link up, because some email apps open links to scan them.
export default async function ConfirmEmailPage({ searchParams }) {
  const { token_hash: tokenHash } = await searchParams;
  const { user } = await getCurrentUser();
  const isLinkComplete = typeof tokenHash === "string" && tokenHash !== "";

  // A link that went to a mistyped address ends here, because a stranger isn't signed in.
  if (!user || !isLinkComplete) {
    return (
      <AuthCard
        title="Confirm your email address"
        subtitle={
          isLinkComplete
            ? "Sign in to your account in this browser first. Then open the link from the email again."
            : "This link isn't complete. Open it from the email again."
        }
      >
        {!user && (
          <Link href="/login" className="signup-link">Sign in</Link>
        )}
      </AuthCard>
    );
  }

  return (
    <AuthCard
      title="Confirm your email address"
      subtitle={
        user.new_email ? `From ${user.email} to ${user.new_email}` : `Now it is ${user.email}`
      }
    >
      <ConfirmEmailForm tokenHash={tokenHash} />
    </AuthCard>
  );
}
