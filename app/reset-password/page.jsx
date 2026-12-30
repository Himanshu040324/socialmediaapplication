import { redirect } from "next/navigation";
import AuthCard from "@/components/auth/AuthCard";
import ResetPasswordForm from "@/components/auth/ResetPasswordForm";
import { INVALID_LINK_PATH } from "@/lib/passwordReset";

export const metadata = { title: "Choose a new password" };

// The reset email links here with ?token_hash=... That address is set in the
// "Reset password" email template in the Supabase dashboard. Opening the page must
// not use the link up, because some email apps open links to scan them.
export default async function ResetPasswordPage({ searchParams }) {
  const { token_hash: tokenHash } = await searchParams;
  if (typeof tokenHash !== "string" || !tokenHash) redirect(INVALID_LINK_PATH);

  return (
    <AuthCard
      title="Choose a new password"
      subtitle="You'll be signed out on your other devices"
    >
      <ResetPasswordForm tokenHash={tokenHash} />
    </AuthCard>
  );
}
