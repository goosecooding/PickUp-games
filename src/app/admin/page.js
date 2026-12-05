import { Suspense } from "react";
import Link from "next/link";
import { isAdmin } from "@/lib/admin-auth";
import {
  getAdminPlayedMatches,
  getAdminUpcomingMatches,
  getKnownLocations,
  getPlayersOverview,
} from "@/lib/admin-data";
import { SPORTS, formatMatchDay, formatMatchTime } from "@/lib/format";
import { CreateMatchForm } from "./CreateMatchForm";
import { logout } from "./actions";
import { LoginForm } from "./LoginForm";
import { PlayersManager } from "./PlayersManager";

export const metadata = {
  title: "Admin · Pickup Games",
  robots: { index: false, follow: false },
};

// The shell is static; reading the cookie happens inside <Suspense> at request time.
export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pb-10 pt-4">
      <Suspense fallback={<div className="mt-10 h-40 animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />}>
        <AdminGate />
      </Suspense>
    </main>
  );
}

async function AdminGate() {
  // Page-level check: decides what to SHOW. The actions re-check on their own.
  if (!(await isAdmin())) return <LoginForm />;

  const [players, matches, playedMatches, locations] = await Promise.all([
    getPlayersOverview(),
    getAdminUpcomingMatches(),
    getAdminPlayedMatches(),
    getKnownLocations(),
  ]);

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-bold">Admin</h1>
        <form action={logout}>
          <button className="min-h-11 px-2 text-sm text-neutral-500 underline">Log out</button>
        </form>
      </div>
      <CreateMatchForm locations={locations} />
      <UpcomingMatches matches={matches} />
      <PlayedMatches matches={playedMatches} />
      <PlayersManager players={players} />
    </div>
  );
}

function UpcomingMatches({ matches }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-bold">Upcoming matches</h2>
      {matches.length === 0 ? (
        <p className="text-sm text-neutral-500">No upcoming matches.</p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
          {matches.map((m) => {
            const inCount = Math.min(m.registered, m.max_players);
            return (
              <li key={m.id}>
                <Link href={`/admin/matches/${m.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-neutral-100 dark:active:bg-neutral-800">
                  <span className="shrink-0 text-2xl">{SPORTS[m.sport].icon}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">
                      {formatMatchDay(m.starts_at)} · <span className="tabular-nums">{formatMatchTime(m.starts_at)}</span>
                    </p>
                    <p className="truncate text-xs text-neutral-500">
                      {inCount}/{m.max_players} players
                      {m.registered > m.max_players && ` +${m.registered - m.max_players} waiting`}
                      {" · "}
                      {m.assigned > 0 ? `${m.assigned} in teams` : "teams not split"}
                    </p>
                  </div>
                  <span className="shrink-0 text-neutral-400">›</span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}

function PlayedMatches({ matches }) {
  return (
    <section>
      <h2 className="mb-1 text-lg font-bold">Played matches</h2>
      <p className="mb-3 text-xs text-neutral-500">Tap a match to fix its score or stats.</p>
      {matches.length === 0 ? (
        <p className="text-sm text-neutral-500">No played matches yet.</p>
      ) : (
        <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
          {matches.map((m) => (
            <li key={m.id}>
              <Link href={`/admin/matches/${m.id}`} className="flex items-center gap-3 px-4 py-3 active:bg-neutral-100 dark:active:bg-neutral-800">
                <span className="shrink-0 text-2xl">{SPORTS[m.sport].icon}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">
                    {formatMatchDay(m.starts_at)} · <span className="tabular-nums">{formatMatchTime(m.starts_at)}</span>
                  </p>
                  <p className="truncate text-xs text-neutral-500">{m.location || "—"}</p>
                </div>
                <span className="shrink-0 font-bold tabular-nums">
                  <span className="text-sky-600">{m.score_a}</span>
                  <span className="text-neutral-400"> : </span>
                  <span className="text-orange-600">{m.score_b}</span>
                </span>
                <span className="shrink-0 text-xs font-medium text-sky-600">Edit ›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
