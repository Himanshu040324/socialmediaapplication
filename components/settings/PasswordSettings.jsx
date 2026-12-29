import ReloadButton from "@/components/ReloadButton";
import AddPassword from "@/components/settings/AddPassword";
import ChangePasswordForm from "@/components/settings/ChangePasswordForm";
import { getResendWait } from "@/lib/passwordReset";

// `hasPassword` is null when it couldn't be checked.
export default async function PasswordSettings({ hasPassword, email }) {
  if (hasPassword === null) {
    return (
      <p className="text-sm text-mv-muted">
        Could not load your password settings.{" "}
        <ReloadButton className="text-mv-accent underline underline-offset-2 hover:text-mv-text aria-disabled:opacity-50">
          Try again
        </ReloadButton>
      </p>
    );
  }

  if (!hasPassword) {
    return <AddPassword email={email} initialWait={await getResendWait()} />;
  }
  return <ChangePasswordForm email={email} />;
}
