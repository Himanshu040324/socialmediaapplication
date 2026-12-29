import Link from "next/link";
import { redirect } from "next/navigation";
import AuthCard from "@/components/auth/AuthCard";
import DeleteAccountStep from "@/components/settings/DeleteAccountStep";
import DeletionSummary from "@/components/settings/DeletionSummary";
import { getCurrentUser } from "@/lib/auth";

export const metadata = { title: "Delete your account | sma" };

// Not in the (main) folder: people who are banned or have no username yet can't open the
// pages there, but they can delete their account.
export default async function DeleteAccountPage({ searchParams }) {
  const { user, profile } = await getCurrentUser();
  if (!user) redirect("/login");

  const { error } = await searchParams;

  return (
    <AuthCard
      title="Delete your account"
      subtitle={profile?.username ? `u/${profile.username} · ${user.email}` : user.email}
    >
      <DeletionSummary username={profile?.username} isBanned={profile?.is_banned} />
      <DeleteAccountStep user={user} errorCode={error} />

      <p className="signup-text">
        Changed your mind?{" "}
        <Link href="/settings" className="signup-link">Keep my account</Link>
      </p>
    </AuthCard>
  );
}
