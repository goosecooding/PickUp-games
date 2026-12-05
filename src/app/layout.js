import { Geist } from "next/font/google";
import Link from "next/link";
import { PlayerBar, PlayerProvider } from "@/components/PlayerProvider";
import { NavTabs } from "@/components/NavTabs";
import { Splash } from "@/components/Splash";
import { splashHeadScript } from "@/lib/splash";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});


export const metadata = {
  title: "Pickup Games",
  description: "Football & basketball pickup matches with friends",
};

export const viewport = {
  // Colors the phone's browser bar to match the page.
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fafafa" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0a0a" },
  ],
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      // The head script below adds data-splash before React loads.
      suppressHydrationWarning
      className={`${geistSans.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: splashHeadScript }} />
      </head>
      <body className="min-h-full flex flex-col bg-neutral-50 dark:bg-neutral-950">
        <Splash />
        <PlayerProvider>
          <header className="sticky top-0 z-40 border-b border-neutral-200 bg-neutral-50/90 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/90">
            <div className="mx-auto flex h-14 w-full max-w-md items-center justify-between gap-3 px-4">
              <Link href="/" className="shrink-0 text-lg font-bold">
                Pickup Games
              </Link>
              <PlayerBar />
            </div>
            <NavTabs />
          </header>
          {children}
        </PlayerProvider>
      </body>
    </html>
  );
}
