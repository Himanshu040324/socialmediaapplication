"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { checkCurrentPassword } from "@/lib/currentPassword";
import { canChangeEmail } from "@/lib/emailChange";
import { parseChangeEmailForm } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

const CHANGE_ERRORS = new Map([
  ["email_exists", "This address can't be used. Choose another one."],
  ["email_address_invalid", "Enter a valid email address."],
  ["validation_failed", "Enter a valid email address."],
  ["over_email_send_rate_limit", "You just asked for this. Please wait a minute and try again."],
]);

// Emails a link to the old and to the new address. Nothing changes until both are used.
export async function changeEmailAction(formData) {
  const user = await requireUser();

  const { newEmail, currentPassword, error: formError } = parseChangeEmailForm(formData);
  if (formError) return { error: formError };
  if (newEmail.toLowerCase() === user.email) {
    return { error: "This is already your email address." };
  }
  if (!(await canChangeEmail())) {
    return { error: "Email addresses can't be changed at the moment." };
  }

  const supabase = await createClient();
  const passwordError = await checkCurrentPassword(supabase, user, currentPassword);
  if (passwordError) return { error: passwordError };

  const { error } = await supabase.auth.updateUser({ email: newEmail });
  if (error) {
    console.error("Could not change the email address:", error.message);
    return {
      error: CHANGE_ERRORS.get(error.code) ?? "Could not send the links. Please try again.",
    };
  }

  revalidatePath("/settings");
  return { error: null };
}

// Uses the link from one of the two emails. `isDone` is true after the second one.
export async function confirmEmailAction(tokenHash) {
  await requireUser();

  const supabase = await createClient();
  const { data, error } = await supabase.auth.verifyOtp({
    type: "email_change",
    token_hash: tokenHash,
  });
  if (error?.code === "otp_expired") {
    return { error: "This link is too old or was already used." };
  }
  if (error) {
    console.error("Could not confirm the email address:", error.message);
    return { error: "Could not confirm it. Please try again." };
  }
  return { error: null, isDone: Boolean(data.session) };
}
