"use client";

import { splitRoster } from "@/lib/roster";
import { usePlayer } from "@/components/PlayerProvider";
import { useLiveRegistrations } from "@/components/LiveRegistrations";

/**
 * Live "who's coming" list + waitlist for an upcoming match.
 * Uses the server-rendered list for the first paint, then the live one.
 * @param {{ matchId: string, max: number, initial: import('@/lib/matches').DetailRegistration[] }} props
 */
export function LiveRoster({ matchId, max, initial }) {
  const { list } = useLiveRegistrations(matchId);
  const { player } = usePlayer();
  const { players, waitlist } = splitRoster(list ?? initial, max);
  const hasTeams = players.some((r) => r.team);

  return (
    <div className="flex flex-col gap-6">
      <section>
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
          Players <span className="tabular-nums">{players.length}/{max}</span>
        </h2>
        {players.length === 0 ? (
          <p className="text-sm text-neutral-500">Nobody yet. Be the first!</p>
        ) : (
          <ol className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
            {players.map((r, i) => (
              <Row key={r.player_id} index={`${i + 1}`} reg={r} isMe={r.player_id === player?.id} showTeam={hasTeams} />
            ))}
          </ol>
        )}
      </section>

      {waitlist.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-neutral-500">
            Waitlist <span className="tabular-nums">{waitlist.length}</span>
          </h2>
          <ol className="divide-y divide-neutral-200 rounded-2xl border border-dashed border-neutral-300 dark:divide-neutral-800 dark:border-neutral-700">
            {waitlist.map((r, i) => (
              <Row key={r.player_id} index={`#${i + 1}`} reg={r} isMe={r.player_id === player?.id} muted />
            ))}
          </ol>
          <p className="mt-1 text-xs text-neutral-500">If someone leaves, #1 gets their spot automatically.</p>
        </section>
      )}
    </div>
  );
}

function Row({ index, reg, isMe, showTeam = false, muted = false }) {
  return (
    <li className={`flex min-h-11 items-center gap-3 px-4 py-2 ${isMe ? "bg-sky-50 dark:bg-sky-950/50" : ""}`}>
      <span className="w-6 shrink-0 text-xs tabular-nums text-neutral-400">{index}</span>
      <span className={`min-w-0 flex-1 truncate ${muted ? "text-neutral-500" : "font-medium"}`}>
        {reg.name}
        {isMe && <span className="ml-1 text-xs font-normal text-sky-600">(you)</span>}
      </span>
      {showTeam && reg.team && (
        <span
          className={`shrink-0 rounded-md px-2 py-0.5 text-xs font-bold text-white ${
            reg.team === "A" ? "bg-sky-600" : "bg-orange-500"
          }`}
        >
          {reg.team}
        </span>
      )}
    </li>
  );
}
