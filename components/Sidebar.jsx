"use client";

import Link from "next/link";
import Image from "next/image";
import { usePathname, useSearchParams } from "next/navigation";
import { logoutAction } from "@/actions/logoutAction";
import LegalLinks from "@/components/legal/LegalLinks";
import LinkProgress from "@/components/navigation/LinkProgress";
import {
  COMMUNITIES_PATH,
  getCommunitiesHref,
  parseCommunitySort,
} from "@/lib/communityView";
import {
  Home,
  Compass,
  Bell,
  User,
  Bookmark,
  TrendingUp,
  Users,
  BarChart2,
  LogOut,
  PenSquare,
  Settings,
} from "lucide-react";

const navItems = [
  {
    group: "Main",
    links: [
      { href: "/feed", label: "Home", icon: Home },
      { href: COMMUNITIES_PATH, label: "Communities", icon: Compass },
      { href: "/notifications", label: "Notifications", icon: Bell },
    ],
  },
  {
    group: "You",
    links: [
      { href: "/profile", label: "Profile", icon: User },
      { href: "/bookmarks", label: "Bookmarks", icon: Bookmark },
      { href: "/settings", label: "Settings", icon: Settings },
    ],
  },
  {
    group: "Discover",
    links: [
      { href: "/stats", label: "Stats", icon: BarChart2 },
      { href: getCommunitiesHref("top"), label: "Trending", icon: TrendingUp },
      { href: getCommunitiesHref("new"), label: "New Communities", icon: Users },
    ],
  },
];

function UserAvatar({ avatarUrl, userName, size = 36 }) {
  const initials = userName
    ? userName
        .split(" ")
        .map((w) => w[0])
        .join("")
        .toUpperCase()
        .slice(0, 2)
    : "?";

  if (avatarUrl) {
    return (
      <Image
        src={avatarUrl}
        alt={userName || "User avatar"}
        width={size}
        height={size}
        // Pictures come from Google, GitHub or Supabase. Next.js refuses hosts it
        // isn't configured for, and gains nothing by resizing one this small.
        unoptimized
        referrerPolicy="no-referrer"
        style={{
          borderRadius: "50%",
          objectFit: "cover",
          flexShrink: 0,
          border: "2px solid var(--mv-border)",
        }}
      />
    );
  }

  // Fallback: initials avatar
  return (
    <div
      style={{
        width: size,
        height: size,
        borderRadius: "50%",
        background: "linear-gradient(135deg, var(--mv-primary) 0%, var(--mv-pink) 100%)",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0,
        fontSize: size * 0.36 + "px",
        fontWeight: 700,
        color: "#fff",
        fontFamily: "Syne, sans-serif",
        border: "2px solid var(--mv-border)",
      }}
    >
      {initials}
    </div>
  );
}

// The link of the page that is open. The lists of communities have the same path, so
// the address says which one it is.
function getCurrentHref(pathname, searchParams) {
  return pathname === COMMUNITIES_PATH
    ? getCommunitiesHref(parseCommunitySort(searchParams.getAll("sort")))
    : pathname;
}

// The value for `aria-current`: "page" for the link of the open page, "true" for the
// link of the part of the site that the page is in.
function getAriaCurrent(href, currentHref) {
  if (href === currentHref) return "page";
  return currentHref.startsWith(`${href}/`) ? "true" : undefined;
}

// Fills the box it is put in: the column next to the page, or the menu on small screens.
export default function Sidebar({ userId, userName, avatarUrl, isAdmin }) {
  const currentHref = getCurrentHref(usePathname(), useSearchParams());

  return (
    <div
      style={{
        height: "100%",
        overflowY: "auto",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "16px 12px",
        scrollbarWidth: "none",
      }}
    >
      {/* Top nav groups */}
      <div style={{ display: "flex", flexDirection: "column", gap: "24px" }}>
        {/* Create Post CTA */}
        <Link
          href="/submit"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            gap: "8px",
            padding: "9px 16px",
            borderRadius: "10px",
            background:
              "linear-gradient(135deg, var(--mv-primary) 0%, var(--mv-pink) 100%)",
            color: "#fff",
            fontFamily: "Syne, sans-serif",
            fontWeight: 600,
            fontSize: "13px",
            textDecoration: "none",
            letterSpacing: "0.01em",
            transition: "opacity 0.15s ease",
            boxShadow: "0 2px 12px rgba(124,111,224,0.25)",
          }}
          onMouseEnter={(e) => (e.currentTarget.style.opacity = "0.88")}
          onMouseLeave={(e) => (e.currentTarget.style.opacity = "1")}
        >
          <PenSquare size={14} strokeWidth={2.5} />
          Create Post
        </Link>

        {/* Nav groups */}
        {navItems.map(({ group, links }) => (
          <div key={group}>
            <p
              style={{
                fontFamily: "Syne, sans-serif",
                fontSize: "10px",
                fontWeight: 600,
                letterSpacing: "0.1em",
                textTransform: "uppercase",
                color: "var(--mv-dim)",
                padding: "0 10px",
                marginBottom: "4px",
              }}
            >
              {group}
            </p>

            <div
              style={{ display: "flex", flexDirection: "column", gap: "2px" }}
            >
              {links.map(({ href, label, icon: Icon }) => {
                const ariaCurrent = getAriaCurrent(href, currentHref);
                const active = ariaCurrent !== undefined;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={ariaCurrent}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "10px",
                      padding: "8px 10px",
                      borderRadius: "9px",
                      textDecoration: "none",
                      fontFamily: "Syne, sans-serif",
                      fontSize: "13.5px",
                      fontWeight: active ? 600 : 500,
                      color: active ? "var(--mv-text)" : "var(--mv-muted)",
                      backgroundColor: active
                        ? "var(--mv-surface-2)"
                        : "transparent",
                      borderLeft: active
                        ? "2px solid var(--mv-primary)"
                        : "2px solid transparent",
                      transition: "all 0.15s ease",
                    }}
                    onMouseEnter={(e) => {
                      if (!active) {
                        e.currentTarget.style.backgroundColor =
                          "var(--mv-surface)";
                        e.currentTarget.style.color = "var(--mv-text)";
                      }
                    }}
                    onMouseLeave={(e) => {
                      if (!active) {
                        e.currentTarget.style.backgroundColor = "transparent";
                        e.currentTarget.style.color = "var(--mv-muted)";
                      }
                    }}
                  >
                    <Icon
                      size={15}
                      strokeWidth={active ? 2.5 : 2}
                      style={{
                        color: active ? "var(--mv-accent)" : "inherit",
                        flexShrink: 0,
                      }}
                    />
                    {label}
                    <LinkProgress />
                  </Link>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom — user card + logout */}
      <div
        style={{
          paddingTop: "12px",
          borderTop: "0.5px solid var(--mv-border)",
          display: "flex",
          flexDirection: "column",
          gap: "4px",
        }}
      >
        {/* User profile card */}
        <Link
          href="/profile"
          style={{
            display: "flex",
            alignItems: "center",
            gap: "10px",
            padding: "8px 10px",
            borderRadius: "9px",
            textDecoration: "none",
            transition: "background 0.15s ease",
          }}
          onMouseEnter={(e) =>
            (e.currentTarget.style.backgroundColor = "var(--mv-surface)")
          }
          onMouseLeave={(e) =>
            (e.currentTarget.style.backgroundColor = "transparent")
          }
        >
          <UserAvatar avatarUrl={avatarUrl} userName={userName} size={34} />

          <div style={{ minWidth: 0, flex: 1 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  fontFamily: "Syne, sans-serif",
                  fontSize: "13px",
                  fontWeight: 600,
                  color: "var(--mv-text)",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  whiteSpace: "nowrap",
                  maxWidth: "100px",
                }}
              >
                {userName || "User"}
              </span>

              {isAdmin && (
                <span
                  style={{
                    fontSize: "9px",
                    fontWeight: 700,
                    fontFamily: "Syne, sans-serif",
                    letterSpacing: "0.06em",
                    textTransform: "uppercase",
                    color: "#fff",
                    backgroundColor: "#e53e3e",
                    padding: "1px 5px",
                    borderRadius: "4px",
                    flexShrink: 0,
                    lineHeight: "1.6",
                  }}
                >
                  Admin
                </span>
              )}
            </div>

            <span
              style={{
                fontFamily: "Syne, sans-serif",
                fontSize: "11px",
                color: "var(--mv-muted)",
              }}
            >
              View profile
            </span>
          </div>
        </Link>

        {/* Logout button */}
        <form action={logoutAction}>
          <button
            type="submit"
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              gap: "10px",
              padding: "8px 10px",
              borderRadius: "9px",
              fontFamily: "Syne, sans-serif",
              fontSize: "13.5px",
              fontWeight: 500,
              color: "var(--mv-muted)",
              backgroundColor: "transparent",
              border: "none",
              cursor: "pointer",
              transition: "all 0.15s ease",
              textAlign: "left",
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.backgroundColor = "rgba(208,111,203,0.08)";
              e.currentTarget.style.color = "var(--mv-pink)";
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.backgroundColor = "transparent";
              e.currentTarget.style.color = "var(--mv-muted)";
            }}
          >
            <LogOut size={15} strokeWidth={2} style={{ flexShrink: 0 }} />
            Logout
          </button>
        </form>

        <LegalLinks className="px-2.5 pt-2" />
      </div>
    </div>
  );
}