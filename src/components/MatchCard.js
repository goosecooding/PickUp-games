import Link from "next/link";
import { SPORTS, formatMatchDate, formatMatchDay, formatMatchTime } from "@/lib/format";
import { LiveCounter, RegisterButton } from "@/components/LiveRegistrations";

/** @param {{ match: import('@/lib/matches').MatchWithCount }} props */
export function UpcomingMatchCard({ match }) {
  const sport = SPORTS[match.sport];
  // The button is a sibling of the <Link>, not inside it: a tap on it must not navigate.
  return (
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 dark:border-neutral-800 dark:bg-neutral-900">
      <Link href={`/matches/${match.id}`} className="flex items-center gap-3">
        <span className="shrink-0 text-3xl" aria-label={sport.label}>
          {sport.icon}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate font-semibold">{formatMatchDay(match.starts_at)}</p>
          <p className="truncate text-sm text-neutral-500">
            <span className="font-medium tabular-nums text-foreground">{formatMatchTime(match.starts_at)}</span>
            {" · "}
            {match.location || "Location TBA"}
          </p>
        </div>
        <LiveCounter matchId={match.id} initial={match.registered} max={match.max_players} />
      </Link>
      <div className="mt-3">
        <RegisterButton matchId={match.id} max={match.max_players} />
      </div>
    </div>
  );
}

/** @param {{ match: import('@/lib/matches').MatchWithCount }} props */
export function PastMatchCard({ match }) {
  const sport = SPORTS[match.sport];
  const cancelled = match.status === "cancelled";
  return (
    <Link
      href={`/matches/${match.id}`}
      className={`flex items-center gap-3 rounded-xl px-3 py-2.5 active:bg-neutral-100 dark:active:bg-neutral-900 ${
        cancelled ? "opacity-50" : ""
      }`}
    >
      <span className="shrink-0 text-xl" aria-label={sport.label}>
        {sport.icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{formatMatchDate(match.starts_at)}</p>
        <p className="truncate text-xs text-neutral-500">{match.location || "—"}</p>
      </div>
      {cancelled ? (
        <span className="shrink-0 text-xs font-medium uppercase text-neutral-500">Cancelled</span>
      ) : (
        <span className="shrink-0 font-semibold tabular-nums">
          {match.score_a ?? "–"} : {match.score_b ?? "–"}
        </span>
      )}
    </Link>
  );
}
