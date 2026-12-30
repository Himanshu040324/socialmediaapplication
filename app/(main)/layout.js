import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import PersonMenu from "@/components/blocks/PersonMenu";
import MobileMenu from "@/components/navigation/MobileMenu";
import NotificationsProvider from "@/components/notifications/NotificationsProvider";
import { getCurrentUser, requireUser } from "@/lib/auth";
import { CHOOSE_USERNAME_PATH } from "@/lib/homePath";

export default async function MainLayout({ children }) {
  const user = await requireUser();
  const { profile } = await getCurrentUser();

  // Google and GitHub accounts start without a username.
  if (profile && !profile.username) redirect(CHOOSE_USERNAME_PATH);

  const userName =
    profile?.username ||
    user.user_metadata?.full_name ||
    user.user_metadata?.name ||
    user.email?.split("@")[0] ||
    "User";

  const avatarUrl =
    profile?.avatar_url || user.user_metadata?.avatar_url || null;

  const isAdmin = profile?.role === "admin";

  const sidebar = (
    <Sidebar
      userId={user.id}
      userName={userName}
      avatarUrl={avatarUrl}
      isAdmin={isAdmin}
    />
  );

  return (
    <NotificationsProvider key={user.id} userId={user.id}>
      <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <Navbar menu={<MobileMenu>{sidebar}</MobileMenu>} />

        <div style={{ display: "flex", flex: 1 }}>
          <aside className="hidden md:block w-55 shrink-0 sticky top-14 h-[calc(100dvh-3.5rem)] bg-mv-bg border-r-[0.5px] border-mv-border">
            {sidebar}
          </aside>

          {/* The pages have their own margin, which is enough on small screens. */}
          <main className="flex-1 min-w-0 md:p-6 bg-mv-bg">{children}</main>
        </div>
      </div>
      <PersonMenu />
    </NotificationsProvider>
  );
}