import FieldStyles from "@/components/auth/FieldStyles";
import AccountDetails from "@/components/settings/AccountDetails";
import PasswordSettings from "@/components/settings/PasswordSettings";
import SettingsSection from "@/components/settings/SettingsSection";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { hasPassword } from "@/lib/currentPassword";
import { createClient } from "@/utils/supabase/server";

export const metadata = { title: "Settings | sma" };

export default async function SettingsPage() {
  const user = await requireUser();
  const { profile } = await getCurrentUser();
  const supabase = await createClient();

  return (
    <div className="mx-auto max-w-2xl px-4 py-8 font-sans">
      <h1 className="mb-6 text-base font-bold tracking-tight text-mv-text">Settings</h1>

      <div className="flex flex-col gap-5">
        <SettingsSection title="Account">
          <AccountDetails username={profile?.username} email={user.email} />
        </SettingsSection>

        <SettingsSection title="Password">
          <PasswordSettings
            hasPassword={await hasPassword(supabase)}
            email={user.email}
          />
        </SettingsSection>
      </div>

      <FieldStyles />
    </div>
  );
}
