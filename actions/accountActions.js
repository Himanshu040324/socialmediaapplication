"use server";

import { headers } from "next/headers";
import { redirect, RedirectType } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { checkCurrentPassword, hasPassword } from "@/lib/currentPassword";
import { deleteAllImages } from "@/lib/images/storage";
import { getLinkedProviders, startSigningInAgain } from "@/lib/signInAgain";
import { parseCurrentPassword, parseDeleteAccountForm } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

// Banned people and people without a username can delete their account too, so these
// don't use requireUser.
async function requireAccount() {
  const { user } = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}

// For accounts without a password. Sends the browser to Google or GitHub.
export async function signInAgainAction(providerId) {
  const user = await requireAccount();
  const provider = getLinkedProviders(user).find(({ id }) => id === providerId);
  if (!provider) return { error: "Your account isn't linked to that. Reload the page." };

  const origin = (await headers()).get("origin");
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: provider.id,
    options: {
      redirectTo: `${origin}/auth/callback`,
      // Google then suggests the right account.
      queryParams: { login_hint: user.email },
    },
  });
  if (error) {
    console.error("Could not start signing in again:", error.message);
    return { error: `Could not open ${provider.name}. Please try again.` };
  }

  await startSigningInAgain(user.id);
  redirect(data.url);
}

// Returns the message to show, or null when it's right. Accounts without a password have
// nothing to check here: the database refuses them if they didn't just sign in.
async function checkPassword(supabase, user, formData) {
  const isPasswordNeeded = await hasPassword(supabase);
  if (isPasswordNeeded === null) return "Could not check your account. Please try again.";
  if (!isPasswordNeeded) return null;

  const { currentPassword, error } = parseCurrentPassword(formData);
  return error ?? checkCurrentPassword(supabase, user, currentPassword);
}

// When the connection to the database breaks, the account can be gone after all.
async function isAccountGone(supabase) {
  const { error } = await supabase.auth.getUser();
  return error?.code === "user_not_found";
}

// The database deletes the account that is signed in. It takes no account from here, so
// this can't delete somebody else's.
export async function deleteAccountAction(formData) {
  const user = await requireAccount();

  const { email, error: formError } = parseDeleteAccountForm(formData);
  if (formError) return { error: formError };
  // Someone can sign in to another account in another tab while this page is open.
  if (email !== user.email) {
    return { error: "You're signed in to another account now. Reload the page." };
  }

  const supabase = await createClient();
  const passwordError = await checkPassword(supabase, user, formData);
  if (passwordError) return { error: passwordError };

  const { error } = await supabase.rpc("delete_account");
  if (error?.code === "PT403") redirect("/delete-account?error=too_long_ago");
  if (error?.code === "PT409") redirect("/delete-account");
  if (error && !(await isAccountGone(supabase))) {
    console.error("Could not delete an account:", error.message);
    return { error: "Could not delete your account. Please try again." };
  }

  const areImagesDeleted = await deleteAllImages(supabase, user.id);
  await supabase.auth.signOut({ scope: "local" });
  redirect(
    `/login?notice=${areImagesDeleted ? "account_deleted" : "account_deleted_images_left"}`,
    RedirectType.replace,
  );
}
