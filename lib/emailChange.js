// Supabase asks both the old and the new address to confirm a change, but only when its
// setting "Confirm email" is on. The app offers the change only then.
export async function canChangeEmail() {
  try {
    const response = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`, {
      headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY },
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`The answer was ${response.status}.`);
    return (await response.json()).mailer_autoconfirm === false;
  } catch (error) {
    console.error("Could not check if emails are confirmed:", error.message);
    return false;
  }
}
