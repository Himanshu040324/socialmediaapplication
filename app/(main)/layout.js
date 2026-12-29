import { redirect } from "next/navigation";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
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

  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh" }}>
      <Navbar userId={user.id} />

      <div style={{ display: "flex", flex: 1 }}>
        <Sidebar
          userId={user.id}
          userName={userName}
          avatarUrl={avatarUrl}
          isAdmin={isAdmin}
        />

        <main
          style={{
            flex: 1,
            minWidth: 0,
            padding: "24px",
            backgroundColor: "var(--mv-bg)",
          }}
        >
          {children}
        </main>
      </div>
    </div>
  );
}