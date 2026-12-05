import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMatchDetail } from "@/lib/matches";
import { SPORTS, formatMatchDay, formatMatchTime } from "@/lib/format";
import { LiveRegistrationsProvider, RegisterButton } from "@/components/LiveRegistrations";
import { LiveRoster } from "@/components/LiveRoster";
import { SectionError } from "@/components/SectionError";

// Shown as the link preview when the match is shared in the group chat.
export async function generateMetadata({ params }) {
  const { id } = await params;
  const match = await getMatchDetail(id); // same request as the page → no second query (React cache)
  if (!match) return { title: "Match not found · Pickup Games" };

  const sport = SPORTS[match.sport];
  const when = `${formatMatchDay(match.starts_at)}, ${formatMatchTime(match.starts_at)}`;
  const description =
    match.status === "played"
      ? `Final score: Team A ${match.score_a} : ${match.score_b} Team B`
      : match.status === "cancelled"
        ? "This match was cancelled."
        : `${match.location || "Location TBA"} · ${Math.min(match.registrations.length, match.max_players)}/${match.max_players} players`;

  return {
    title: `${sport.icon} ${sport.label} · ${when}`,
    description,
    openGraph: { title: `${sport.icon} ${sport.label} · ${when}`, description },
  };
}

// Not async: `params` is awaited inside <Suspense>, so the shell stays static.
export default function MatchPage({ params }) {
  return (
    <main className="mx-auto w-full max-w-md flex-1 px-4 pb-10 pt-2">
      <Link href="/" className="inline-flex min-h-11 items-center text-sm text-neutral-500">
        ← All matches
      </Link>
      <SectionError what="this match">
        <Suspense fallback={<DetailSkeleton />}>
          <MatchDetail params={params} />
        </Suspense>
      </SectionError>
    </main>
  );
}

async function MatchDetail({ params }) {
  const { id } = await params;
  const match = await getMatchDetail(id);
  if (!match) notFound();

  const sport = SPORTS[match.sport];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-3">
        <span className="shrink-0 text-5xl" aria-label={sport.label}>
          {sport.icon}
        </span>
        <div className="min-w-0">
          <h1 className="truncate text-2xl font-bold">{formatMatchDay(match.starts_at)}</h1>
          <p className="truncate text-neutral-500">
            <span className="font-semibold tabular-nums text-foreground">{formatMatchTime(match.starts_at)}</span>
            {" · "}
            {match.location || "Location TBA"}
          </p>
        </div>
      </header>

      {match.status === "upcoming" && <Upcoming match={match} />}
      {match.status === "played" && <Played match={match} statLabel={sport.statLabel} />}
      {match.status === "cancelled" && (
        <p className="rounded-2xl bg-neutral-100 p-4 text-center text-neutral-600 dark:bg-neutral-900 dark:text-neutral-400">
          🚫 This match was cancelled.
        </p>
      )}
    </div>
  );
}

// ---------- upcoming ----------

function Upcoming({ match }) {
  return (
    <LiveRegistrationsProvider matchIds={[match.id]}>
      <RegisterButton matchId={match.id} max={match.max_players} />
      <LiveRoster matchId={match.id} max={match.max_players} initial={match.registrations} />
    </LiveRegistrationsProvider>
  );
}

// ---------- played ----------

function Played({ match, statLabel }) {
  // Stats are the source of truth for who played; the team comes from the registration.
  const teamOf = Object.fromEntries(match.registrations.map((r) => [r.player_id, r.team]));
  const nameOf = Object.fromEntries(match.registrations.map((r) => [r.player_id, r.name]));
  const lines = match.stats
    .map((s) => ({ ...s, name: nameOf[s.player_id] ?? "Removed player", team: teamOf[s.player_id] ?? null }))
    .sort((a, b) => b.goals - a.goals || b.assists - a.assists || a.name.localeCompare(b.name));

  const topGoals = Math.max(0, ...lines.map((l) => l.goals));
  const topScorers = topGoals > 0 ? lines.filter((l) => l.goals === topGoals) : [];
  const topIds = new Set(topScorers.map((l) => l.player_id));

  const teams = [
    { team: "A", score: match.score_a, lines: lines.filter((l) => l.team === "A") },
    { team: "B", score: match.score_b, lines: lines.filter((l) => l.team === "B") },
  ];
  const others = lines.filter((l) => l.team !== "A" && l.team !== "B");
  const winner = match.score_a === match.score_b ? null : match.score_a > match.score_b ? "A" : "B";

  return (
    <div className="flex flex-col gap-6">
      {/* Scoreboard */}
      <section className="rounded-3xl bg-neutral-900 p-5 text-white dark:bg-neutral-800">
        <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center">
          <TeamScore team="A" score={match.score_a} won={winner === "A"} />
          <span className="text-2xl font-light text-neutral-500">:</span>
          <TeamScore team="B" score={match.score_b} won={winner === "B"} />
        </div>
        <p className="mt-2 text-center text-xs uppercase tracking-wide text-neutral-400">
          {winner ? `Team ${winner} wins` : "Draw"}
        </p>
      </section>

      {topScorers.length > 0 && (
        <section className="flex items-center gap-3 rounded-2xl bg-amber-50 p-4 dark:bg-amber-950/50">
          <span className="text-3xl">⭐</span>
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">
              Top scorer{topScorers.length > 1 ? "s" : ""}
            </p>
            <p className="truncate font-bold">{topScorers.map((l) => l.name).join(", ")}</p>
            <p className="text-sm text-neutral-600 dark:text-neutral-400">
              {topGoals} {statLabel.toLowerCase()}
            </p>
          </div>
        </section>
      )}

      {teams.map(({ team, score, lines }) => (
        <StatsTable
          key={team}
          title={`Team ${team}`}
          subtitle={`${score}`}
          color={team === "A" ? "text-sky-600" : "text-orange-600"}
          lines={lines}
          topIds={topIds}
          statLabel={statLabel}
        />
      ))}
      {others.length > 0 && (
        <StatsTable title="No team" color="text-neutral-500" lines={others} topIds={topIds} statLabel={statLabel} />
      )}
      {lines.length === 0 && <p className="text-sm text-neutral-500">No player stats were recorded for this match.</p>}
    </div>
  );
}

function TeamScore({ team, score, won }) {
  return (
    <div className="flex flex-col items-center gap-1">
      <span className={`text-sm font-semibold ${team === "A" ? "text-sky-400" : "text-orange-400"}`}>Team {team}</span>
      <span className={`text-5xl font-black tabular-nums ${won ? "" : "text-neutral-400"}`}>{score ?? "–"}</span>
    </div>
  );
}

function StatsTable({ title, subtitle, color, lines, topIds, statLabel }) {
  const short = statLabel === "Points" ? "PTS" : "G";
  return (
    <section>
      <h2 className={`mb-2 flex items-baseline justify-between text-sm font-bold uppercase tracking-wide ${color}`}>
        <span>{title}</span>
        {subtitle && <span className="tabular-nums">{subtitle}</span>}
      </h2>
      <table className="w-full overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left dark:border-neutral-800 dark:bg-neutral-900">
        <thead className="text-xs text-neutral-500">
          <tr className="border-b border-neutral-200 dark:border-neutral-800">
            <th className="px-4 py-2 font-medium">Player</th>
            <th className="w-12 py-2 text-center font-medium" title={statLabel}>{short}</th>
            <th className="w-12 py-2 pr-2 text-center font-medium" title="Assists">A</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
          {lines.map((l) => {
            const top = topIds.has(l.player_id);
            return (
              <tr key={l.player_id} className={top ? "bg-amber-50 dark:bg-amber-950/40" : ""}>
                <td className="max-w-0 truncate px-4 py-2.5 font-medium">
                  {top && <span className="mr-1">⭐</span>}
                  {l.name}
                </td>
                <td className="py-2.5 text-center font-bold tabular-nums">{l.goals}</td>
                <td className="py-2.5 pr-2 text-center tabular-nums text-neutral-600 dark:text-neutral-400">{l.assists}</td>
              </tr>
            );
          })}
          {lines.length === 0 && (
            <tr>
              <td colSpan={3} className="px-4 py-3 text-sm text-neutral-500">No players.</td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}

function DetailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-hidden>
      <div className="flex items-center gap-3">
        <div className="h-12 w-12 animate-pulse rounded-full bg-neutral-200 dark:bg-neutral-800" />
        <div className="flex flex-col gap-2">
          <div className="h-6 w-32 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
          <div className="h-4 w-44 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />
        </div>
      </div>
      <div className="h-11 animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />
      <div className="h-48 animate-pulse rounded-2xl bg-neutral-200 dark:bg-neutral-800" />
    </div>
  );
}
