import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";

// `profiles.role` is the only admin check in the app. A ban overrules it.
export async function getAdminAccess() {
  const { user, profile } = await getCurrentUser();

  return { user, isAdmin: profile?.role === "admin" && !profile.is_banned };
}

// For admin pages and layouts. Call it in every admin page, not only in the
// layout: Next.js can render a page without running its layout again.
export async function requireAdmin() {
  const { user, isAdmin } = await getAdminAccess();

  if (!user) redirect("/login");
  if (!isAdmin) redirect("/feed");

  return user;
}
