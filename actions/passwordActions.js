"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getHomePath } from "@/lib/homePath";
import {
  INVALID_LINK_PATH,
  closeResetLink,
  getResendWait,
  openResetLink,
  startResendWait,
} from "@/lib/passwordReset";
import { parseEmailForm, parseNewPasswordForm } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

// Supabase's own message for these says what is wrong with the password.
const REFUSED_PASSWORD_CODES = new Set([
  "same_password",
  "weak_password",
  "validation_failed",
]);

// Supabase could not be reached at all.
const UNREACHABLE_STATUSES = new Set([0, 502, 503]);

// These happen whether or not the account exists. Supabase's other errors, such
// as asking twice in a minute, only happen when it does, so showing them would
// tell strangers who has an account.
function getSafeEmailError(error) {
  if (UNREACHABLE_STATUSES.has(error.status)) {
    return "Could not send the link. Please try again.";
  }
  if (error.code === "over_request_rate_limit") {
    return "Too many requests. Please wait a few minutes and try again.";
  }
  if (error.code === "validation_failed") {
    return "Enter a valid email address.";
  }
  return null;
}

// `waitSeconds` is how long until this browser can ask again.
export async function requestPasswordResetAction(formData) {
  const { email, error: formError } = parseEmailForm(formData);
  if (formError) return { error: formError, waitSeconds: 0 };

  const waitSeconds = await getResendWait();
  if (waitSeconds > 0) {
    return {
      error: "You just asked for a link. Please wait before asking again.",
      waitSeconds,
    };
  }

  // Supabase only accepts addresses from the project's Redirect URLs list.
  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(email, {
    redirectTo: `${origin}/reset-password`,
  });

  if (error) {
    console.error("Could not send the reset email:", error.message);

    const safeError = getSafeEmailError(error);
    if (safeError) return { error: safeError, waitSeconds: 0 };
  }
  return { error: null, waitSeconds: await startResendWait() };
}

export async function resetPasswordAction(tokenHash, formData) {
  const { password, error: formError } = parseNewPasswordForm(formData);
  if (formError) return { error: formError };

  const supabase = await createClient();

  const linkError = await openResetLink(supabase, tokenHash);
  if (linkError?.code === "otp_expired") redirect(INVALID_LINK_PATH);
  if (linkError) {
    console.error("Could not check the reset link:", linkError.message);
    return { error: "Could not check your reset link. Please try again." };
  }

  // Supabase also signs the account out on every other device.
  const { data, error } = await supabase.auth.updateUser({ password });
  if (error) {
    console.error("Could not save the new password:", error.message);
    return {
      error: REFUSED_PASSWORD_CODES.has(error.code)
        ? error.message
        : "Could not save your password. Please try again.",
    };
  }

  await closeResetLink();
  redirect(await getHomePath(supabase, data.user.id));
}
