"use client";

import { useState, useTransition } from "react";
import { SPORTS } from "@/lib/format";
import { finishMatch } from "../../actions";

/**
 * @param {{
 *   matchId: string,
 *   sport: import('@/lib/types').Sport,
 *   played: boolean,   // true = editing an already played match
 *   players: Array<{ player_id: string, name: string, team: 'A' | 'B' | null }>,
 *   initial: { scoreA: number | null, scoreB: number | null, stats: Array<{ player_id: string, goals: number, assists: number }> },
 * }} props
 */
export function FinishMatchForm({ matchId, sport, played, players, initial }) {
  const statLabel = SPORTS[sport].statLabel; // "Goals" or "Points"

  const [scoreA, setScoreA] = useState(initial.scoreA ?? 0);
  const [scoreB, setScoreB] = useState(initial.scoreB ?? 0);
  const [stats, setStats] = useState(() =>
    Object.fromEntries(initial.stats.map((s) => [s.player_id, { goals: s.goals, assists: s.assists }]))
  );
  const [message, setMessage] = useState(/** @type {{ type: 'error' | 'ok', text: string } | null} */ (null));
  const [isPending, startTransition] = useTransition();

  const statOf = (id) => stats[id] ?? { goals: 0, assists: 0 };
  const setStat = (id, key, value) =>
    setStats((prev) => ({ ...prev, [id]: { goals: 0, assists: 0, ...prev[id], [key]: value } }));

  const teamA = players.filter((p) => p.team === "A");
  const teamB = players.filter((p) => p.team === "B");
  const noTeam = players.filter((p) => !p.team);
  const sum = (team) => team.reduce((total, p) => total + statOf(p.player_id).goals, 0);

  function submit() {
    const question = played
      ? "Save the changes to this result?"
      : `Finish the match ${scoreA} : ${scoreB}? It will move to past matches and count in the rankings.`;
    if (!confirm(question)) return;

    setMessage(null);
    startTransition(async () => {
      try {
        const result = await finishMatch(matchId, {
          scoreA,
          scoreB,
          stats: players.map((p) => ({ player_id: p.player_id, ...statOf(p.player_id) })),
        });
        if (result?.error) setMessage({ type: "error", text: result.error });
        else setMessage({ type: "ok", text: played ? "Result updated ✓" : "Match finished ✓" });
      } catch {
        setMessage({ type: "error", text: "Something went wrong. Are you still logged in?" });
      }
    });
  }

  if (players.length === 0) {
    return <p className="text-sm text-neutral-500">Nobody is registered, so there&apos;s nothing to record.</p>;
  }

  if (noTeam.length > 0) {
    return (
      <p className="rounded-xl bg-amber-50 p-3 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
        Assign a team to every player first ({noTeam.length} left: {noTeam.map((p) => p.name).join(", ")}).
      </p>
    );
  }

  return (
    <div className="flex flex-col gap-5">
      {/* Final score */}
      <div className="grid grid-cols-2 gap-3">
        <ScoreBox team="A" value={scoreA} onChange={setScoreA} hint={`${statLabel.toLowerCase()} by players: ${sum(teamA)}`} />
        <ScoreBox team="B" value={scoreB} onChange={setScoreB} hint={`${statLabel.toLowerCase()} by players: ${sum(teamB)}`} />
      </div>

      {/* Per-player stats, grouped by team */}
      {[
        ["A", teamA],
        ["B", teamB],
      ].map(([team, list]) => (
        <div key={team}>
          <h3 className={`mb-2 text-sm font-bold ${team === "A" ? "text-sky-600" : "text-orange-600"}`}>
            Team {team}
          </h3>
          <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 dark:divide-neutral-800 dark:border-neutral-800">
            {list.map((p) => {
              const s = statOf(p.player_id);
              return (
                <li key={p.player_id} className="px-3 py-2">
                  <p className="mb-1 truncate font-medium">{p.name}</p>
                  <div className="grid grid-cols-2 gap-2">
                    <Stepper label={statLabel} value={s.goals} onChange={(v) => setStat(p.player_id, "goals", v)} />
                    <Stepper label="Assists" value={s.assists} onChange={(v) => setStat(p.player_id, "assists", v)} />
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      ))}

      {message && (
        <p className={`text-sm ${message.type === "error" ? "text-red-600" : "text-emerald-600"}`}>{message.text}</p>
      )}

      <button
        onClick={submit}
        disabled={isPending}
        className="min-h-12 rounded-xl bg-emerald-600 py-3 font-semibold text-white disabled:opacity-50"
      >
        {isPending ? "Saving…" : played ? "Save changes" : `Finish match · ${scoreA} : ${scoreB}`}
      </button>
    </div>
  );
}

function ScoreBox({ team, value, onChange, hint }) {
  return (
    <div
      className={`flex min-w-0 flex-col items-center gap-1 rounded-2xl border p-2 ${
        team === "A" ? "border-sky-200 dark:border-sky-900" : "border-orange-200 dark:border-orange-900"
      }`}
    >
      <p className={`text-sm font-bold ${team === "A" ? "text-sky-600" : "text-orange-600"}`}>Team {team}</p>
      <Stepper label={`Team ${team} score`} value={value} onChange={onChange} big max={300} />
      <p className="text-center text-[11px] text-neutral-500">{hint}</p>
    </div>
  );
}

/** − [ n ] +  — big tap targets, and the number can also be typed. */
function Stepper({ label, value, onChange, big = false, max = 200 }) {
  const clamp = (n) => Math.min(max, Math.max(0, Number.isFinite(n) ? Math.trunc(n) : 0));
  const btn =
    "flex h-11 w-10 shrink-0 items-center justify-center rounded-xl bg-neutral-100 text-xl font-semibold active:bg-neutral-200 dark:bg-neutral-800 dark:active:bg-neutral-700";

  return (
    <div className="flex w-full flex-col gap-0.5">
      {!big && <span className="text-[11px] text-neutral-500">{label}</span>}
      <div className="flex items-center gap-1">
        <button type="button" aria-label={`${label} minus one`} onClick={() => onChange(clamp(value - 1))} className={btn}>
          −
        </button>
        <input
          type="number"
          inputMode="numeric"
          aria-label={label}
          min={0}
          max={max}
          value={value}
          onFocus={(e) => e.target.select()}
          onChange={(e) => onChange(clamp(parseInt(e.target.value, 10)))}
          className={`h-11 w-full min-w-0 rounded-xl bg-transparent text-center font-bold tabular-nums outline-none focus:ring-2 focus:ring-sky-500 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none ${
            big ? "text-2xl" : "text-base"
          }`}
        />
        <button type="button" aria-label={`${label} plus one`} onClick={() => onChange(clamp(value + 1))} className={btn}>
          +
        </button>
      </div>
    </div>
  );
}
