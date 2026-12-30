import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { syne } from "@/lib/fonts";
import { SITE_NAME } from "@/lib/pageTitle";

// Pages only give their own name, for example "Settings".
export const metadata = {
  title: { default: SITE_NAME, template: `%s | ${SITE_NAME}` },
  description:
    "Join communities, share posts, vote on what's worth reading and talk about it in the comments.",
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${syne.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col font-sans bg-mv-bg">
        <ThemeProvider
        
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
