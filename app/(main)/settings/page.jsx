import Link from "next/link";
import FieldStyles from "@/components/auth/FieldStyles";
import AccountDetails from "@/components/settings/AccountDetails";
import ChangeEmailForm from "@/components/settings/ChangeEmailForm";
import PasswordSettings from "@/components/settings/PasswordSettings";
import SettingsSection from "@/components/settings/SettingsSection";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { hasPassword } from "@/lib/currentPassword";
import { canChangeEmail } from "@/lib/emailChange";
import { createClient } from "@/utils/supabase/server";

export const metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser();
  const { profile } = await getCurrentUser();
  const supabase = await createClient();
  const [isPasswordSet, isEmailChangeOn] = await Promise.all([
    hasPassword(supabase),
    canChangeEmail(),
  ]);

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 font-sans">
      <h1 className="mb-6 text-base font-bold tracking-tight text-mv-text">Settings</h1>

      <div className="flex flex-col gap-5">
        <SettingsSection title="Account">
          <AccountDetails
            username={profile?.username}
            email={user.email}
            canChangeEmail={isEmailChangeOn}
          />
        </SettingsSection>

        {isEmailChangeOn && (
          <SettingsSection title="Email address">
            {isPasswordSet === false ? (
              <p className="text-sm text-mv-muted">
                To change your email address, you need a password first.
              </p>
            ) : (
              <ChangeEmailForm email={user.email} newEmail={user.new_email} />
            )}
          </SettingsSection>
        )}

        <SettingsSection title="Password">
          <PasswordSettings hasPassword={isPasswordSet} email={user.email} />
        </SettingsSection>

        <SettingsSection title="Blocked people">
          <p className="mb-3 text-sm text-mv-muted">
            You don&apos;t see what the people you blocked post. Nobody else can see this
            list.
          </p>
          <Link
            href="/settings/blocked"
            className="text-sm font-medium text-mv-accent underline underline-offset-2 hover:text-mv-text"
          >
            See who you blocked
          </Link>
        </SettingsSection>

        <SettingsSection title="Delete account">
          <p className="mb-3 text-sm text-mv-muted">
            Your profile and your private information are deleted. Your posts and comments
            stay, without your name.
          </p>
          <Link
            href="/delete-account"
            className="text-sm font-medium text-red-400 underline underline-offset-2 hover:text-mv-text"
          >
            Delete my account
          </Link>
        </SettingsSection>
      </div>

      <FieldStyles />
    </div>
  );
}
