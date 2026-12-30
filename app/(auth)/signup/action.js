"use server";

import { createClient } from "@/utils/supabase/server";
import { getPathAfterSignIn } from "@/lib/afterSignIn";
import { parseSignupForm } from "@/lib/validation";
import { redirect } from "next/navigation";

export async function signupAction(formData) {
  const { values, error: formError } = parseSignupForm(formData);
  if (formError) return { error: formError };

  const { username, email, password } = values;

  const supabase = await createClient();

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: {
        username,
      },
    },
  });

  if (error) {
    // The database creates the profile during sign-up. If it refuses, for
    // example because the username is taken, Supabase only sends this message.
    if (error.message === "Database error saving new user") {
      console.error("Sign-up failed:", error);
      return {
        error: `Could not create your account. "${username}" may already be taken, so try a different username.`,
      };
    }
    return { error: error.message };
  }

  // If email confirmation is enabled, user won't be auto logged in
  if (data?.user?.identities?.length === 0) {
    return { error: "An account with this email already exists." };
  }

  // If email confirmation is disabled, they are signed in already
  if (data?.session) {
    redirect(await getPathAfterSignIn(supabase, data.user.id));
  }

  // If email confirmation is enabled, show success state
  // return { success: true }
  // replace the last return with this
  redirect("/login?message=Check your email to confirm your account");
}
