import { Syne } from "next/font/google";

// The font of the app. It comes from our own server, not from Google. Tailwind's `font-sans`
// uses the variable (see app/globals.css), so a page needs it on its <html>.
export const syne = Syne({
  variable: "--font-syne",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  // For letters that Syne doesn't have.
  fallback: ["sans-serif"],
});
