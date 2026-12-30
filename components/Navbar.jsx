"use client";

import Link from "next/link";
import NotificationBell from "./NotificationBell";
import SearchBar from "./SearchBar";

// `menu` is the button that opens the sidebar on small screens.
export default function Navbar({ menu }) {
  return (
    <nav
      className="gap-2 px-3 md:gap-4 md:px-6"
      style={{
        backgroundColor: "var(--mv-surface)",
        borderBottom: "0.5px solid var(--mv-border)",
        height: "56px",
        display: "flex",
        alignItems: "center",
        justifyContent: "space-between",
        position: "sticky",
        top: 0,
        zIndex: 50,
      }}
    >
      {menu}

      {/* Logo */}
      <Link
        href="/feed"
        style={{
          fontFamily: "Syne, sans-serif",
          fontWeight: 700,
          fontSize: "18px",
          color: "var(--mv-accent)",
          textDecoration: "none",
          letterSpacing: "-0.3px",
          flexShrink: 0,
        }}
      >
        SMA
      </Link>

      {/* Search bar — takes up remaining space in the middle */}
      <SearchBar />

      {/* Right side — notification bell only */}
      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: "8px",
          flexShrink: 0,
        }}
      >
        <NotificationBell />
      </div>
    </nav>
  );
}
