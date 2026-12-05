"use client";

import { Suspense } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", label: "Matches", isActive: (p) => p === "/" || p.startsWith("/matches") },
  { href: "/rankings", label: "Rankings", isActive: (p) => p.startsWith("/rankings") },
];

// usePathname() is URL data: on dynamic routes (/matches/[id]) it's only known
// at request time, so it must sit inside <Suspense>. The fallback is the same
// tabs without the underline, so the static shell still has the navigation.
export function NavTabs() {
  return (
    <Suspense fallback={<TabsView pathname={null} />}>
      <ActiveTabs />
    </Suspense>
  );
}

function ActiveTabs() {
  return <TabsView pathname={usePathname()} />;
}

function TabsView({ pathname }) {
  return (
    <nav className="mx-auto flex w-full max-w-md gap-6 px-4">
      {TABS.map((tab) => {
        const active = pathname !== null && tab.isActive(pathname);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={`-mb-px flex min-h-10 items-center border-b-2 text-sm font-semibold transition-colors ${
              active ? "border-sky-600 text-foreground" : "border-transparent text-neutral-500"
            }`}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
