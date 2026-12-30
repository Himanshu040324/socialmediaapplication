import Link from "next/link";
import AuthCard from "@/components/auth/AuthCard";
import ForgotPasswordForm from "@/components/auth/ForgotPasswordForm";
import { getResendWait } from "@/lib/passwordReset";

const INVALID_LINK_MESSAGE =
  "That reset link has expired or was already used. Enter your email to get a new one.";

export const metadata = { title: "Forgot your password?" };

// Signed-in people can open this too. They may have forgotten their password on a
// device that still remembers them.
export default async function ForgotPasswordPage({ searchParams }) {
  const { error } = await searchParams;

  return (
    <AuthCard
      title="Forgot your password?"
      subtitle="Enter your email and we'll send you a link to choose a new one"
    >
      <ForgotPasswordForm
        initialError={error === "invalid_link" ? INVALID_LINK_MESSAGE : ""}
        initialWait={await getResendWait()}
      />

      <p className="signup-text">
        Remember it?{" "}
        <Link href="/login" className="signup-link">Sign in</Link>
      </p>
    </AuthCard>
  );
}
