import { Suspense } from "react";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin-auth";
import { getMatchForAdmin } from "@/lib/admin-data";
import { SPORTS, formatMatchDay, formatMatchTime } from "@/lib/format";
import { RealtimeRefresh } from "@/components/RealtimeRefresh";
import { splitRoster } from "@/lib/roster";
import { FinishMatchForm } from "./FinishMatchForm";
import { MatchManager } from "./MatchManager";

export const metadata = {
  title: "Manage match · Pickup Games",
  robots: { index: false, follow: false },
};

// Not async: `params` is a Promise, awaited inside <Suspense> so the shell stays static.
export default function ManageMatchPage({ params }) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pb-10 pt-4">
      <Link href="/admin" className="inline-flex min-h-11 items-center text-sm text-neutral-500">
        ← Admin
      </Link>
      <Suspense fallback={<div className="mt-2 h-64 animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />}>
        <ManageMatch params={params} />
      </Suspense>
    </main>
  );
}

async function ManageMatch({ params }) {
  if (!(await isAdmin())) redirect("/admin");

  const { id } = await params;
  const match = await getMatchForAdmin(id);
  if (!match) notFound();

  const sport = SPORTS[match.sport];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-3">
        <span className="shrink-0 text-4xl" aria-label={sport.label}>
          {sport.icon}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-xl font-bold">{formatMatchDay(match.starts_at)}</h1>
          <p className="truncate text-sm text-neutral-500">
            <span className="font-medium text-foreground">{formatMatchTime(match.starts_at)}</span>
            {" · "}
            {match.location || "Location TBA"}
          </p>
        </div>
      </header>

      {match.status === "cancelled" && (
        <p className="rounded-2xl bg-neutral-100 p-4 text-sm text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">
          This match was <strong>cancelled</strong>. It can no longer be edited.
        </p>
      )}

      {match.status === "upcoming" && (
        <>
          <RealtimeRefresh channelName={`admin-match:${match.id}`} />
          <MatchManager matchId={match.id} max={match.max_players} registrations={match.registrations}>
            <FinishSection match={match} />
          </MatchManager>
        </>
      )}

      {match.status === "played" && (
        <>
          <p className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200">
            Played · final score <strong className="tabular-nums">{match.score_a} : {match.score_b}</strong>. You can still fix mistakes below.
          </p>
          <FinishSection match={match} />
        </>
      )}
    </div>
  );
}

function FinishSection({ match }) {
  // Only the players who actually played (not the waitlist) get a stats line.
  const { players } = splitRoster(match.registrations, match.max_players);
  const played = match.status === "played";

  return (
    <section className="rounded-2xl border border-emerald-200 bg-white p-4 dark:border-emerald-900 dark:bg-neutral-900">
      <h2 className="mb-3 text-lg font-bold">{played ? "Edit result" : "Finish match"}</h2>
      <FinishMatchForm
        // A new key when the roster/teams change resets the form's local state.
        key={players.map((p) => p.player_id + p.team).join()}
        matchId={match.id}
        sport={match.sport}
        played={played}
        players={players.map(({ player_id, name, team }) => ({ player_id, name, team }))}
        initial={{ scoreA: match.score_a, scoreB: match.score_b, stats: match.stats }}
      />
    </section>
  );
}
