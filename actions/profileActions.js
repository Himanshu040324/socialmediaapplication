"use server";

import { redirect } from "next/navigation";
import { getPathAfterSignIn } from "@/lib/afterSignIn";
import { CHOOSE_USERNAME_PATH } from "@/lib/homePath";
import { parseUsernameForm } from "@/lib/validation";
import { createClient } from "@/utils/supabase/server";

export async function chooseUsernameAction(formData) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { username, error: formError } = parseUsernameForm(formData);
  if (formError) return { error: formError };

  // Only fills in a missing username. It never replaces one.
  const { error } = await supabase
    .from("profiles")
    .update({ username })
    .eq("id", user.id)
    .is("username", null);

  // The database refuses a name that someone else has, whatever its capitals.
  if (error?.code === "23505") {
    return { error: `"${username}" is already taken. Try a different username.` };
  }
  if (error) console.error("Could not save the username:", error.message);

  // Still being sent here means that nothing was saved.
  const nextPath = await getPathAfterSignIn(supabase, user.id);
  if (error || nextPath === CHOOSE_USERNAME_PATH) {
    return { error: "Could not save your username. Please try again." };
  }

  redirect(nextPath);
}
