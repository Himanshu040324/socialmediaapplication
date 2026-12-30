"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { getPathAfterSignIn } from "@/lib/afterSignIn";
import { requireUser } from "@/lib/auth";
import { checkCurrentPassword } from "@/lib/currentPassword";
import {
  INVALID_LINK_PATH,
  closeResetLink,
  getResendWait,
  openResetLink,
  startResendWait,
} from "@/lib/passwordReset";
import {
  parseChangePasswordForm,
  parseEmailForm,
  parseNewPasswordForm,
} from "@/lib/validation";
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

// Emails a link to choose a password. `getMessage` turns Supabase's error into the
// message to show, or null to keep it to ourselves. `waitSeconds` is how long until this
// browser can ask again.
async function sendPasswordLink(email, getMessage) {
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
    console.error("Could not send the password link:", error.message);

    const message = getMessage(error);
    if (message) return { error: message, waitSeconds: 0 };
  }
  return { error: null, waitSeconds: await startResendWait() };
}

// Saves the password of the account that is signed in. Supabase also signs that account
// out on every other device. Returns the user, or the message to show.
async function savePassword(supabase, passwords) {
  const { data, error } = await supabase.auth.updateUser(passwords);
  if (!error) return { user: data.user, error: null };

  console.error("Could not save the new password:", error.message);
  return {
    error: REFUSED_PASSWORD_CODES.has(error.code)
      ? error.message
      : "Could not save your password. Please try again.",
  };
}

export async function requestPasswordResetAction(formData) {
  const { email, error } = parseEmailForm(formData);
  if (error) return { error, waitSeconds: 0 };

  return sendPasswordLink(email, getSafeEmailError);
}

// For accounts without a password. The link goes to the account's own address, so someone
// at an open computer can't add a password that only they know.
export async function requestFirstPasswordAction() {
  const user = await requireUser();

  return sendPasswordLink(
    user.email,
    (error) =>
      getSafeEmailError(error) ??
      "Could not send the link. Please wait a minute and try again.",
  );
}

export async function changePasswordAction(formData) {
  const user = await requireUser();

  const { currentPassword, password, error: formError } = parseChangePasswordForm(formData);
  if (formError) return { error: formError };

  const supabase = await createClient();
  const currentError = await checkCurrentPassword(supabase, user, currentPassword);
  if (currentError) return { error: currentError };

  // Supabase checks the current password as well when its own setting for that is on.
  const { error } = await savePassword(supabase, {
    password,
    current_password: currentPassword,
  });
  return { error };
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

  const { user, error } = await savePassword(supabase, { password });
  if (error) return { error };

  await closeResetLink();
  redirect(await getPathAfterSignIn(supabase, user.id));
}
