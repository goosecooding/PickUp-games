"use client";

import { useOptimistic, useState, useTransition } from "react";
import { splitRoster } from "@/lib/roster";
import { cancelMatch, removeRegistration, setTeam } from "../../actions";

/**
 * @param {{
 *   matchId: string,
 *   max: number,
 *   registrations: import('@/lib/admin-data').AdminRegistration[],
 *   children?: React.ReactNode,  // rendered before the "Cancel" zone (the finish form)
 * }} props
 */
export function MatchManager({ matchId, max, registrations, children }) {
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();

  // Optimistic copy of the registrations: changes show instantly ("pencil"),
  // and are replaced by the server's truth when the action finishes ("ink").
  const [regs, applyOptimistic] = useOptimistic(registrations, (state, change) => {
    if (change.type === "team")
      return state.map((r) => (r.player_id === change.playerId ? { ...r, team: change.team } : r));
    if (change.type === "remove") return state.filter((r) => r.player_id !== change.playerId);
    return state;
  });

  const { players, waitlist } = splitRoster(regs, max);
  const countA = players.filter((r) => r.team === "A").length;
  const countB = players.filter((r) => r.team === "B").length;
  const unassigned = players.length - countA - countB;

  function run(optimisticChange, action) {
    setError("");
    startTransition(async () => {
      if (optimisticChange) applyOptimistic(optimisticChange);
      try {
        const result = await action();
        if (result?.error) setError(result.error);
      } catch {
        setError("Something went wrong. Are you still logged in?");
      }
    });
  }

  function toggleTeam(reg, team) {
    const next = reg.team === team ? null : team; // tap again to unassign
    run({ type: "team", playerId: reg.player_id, team: next }, () => setTeam(matchId, reg.player_id, next));
  }

  function remove(reg) {
    if (!confirm(`Remove ${reg.name} from this match?`)) return;
    run({ type: "remove", playerId: reg.player_id }, () => removeRegistration(matchId, reg.player_id));
  }

  function cancel() {
    if (!confirm("Cancel this match? Players will see it as cancelled.")) return;
    run(null, () => cancelMatch(matchId));
  }

  return (
    <div className="flex flex-col gap-6">
      <section>
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2 className="text-lg font-bold">
            Players <span className="font-normal text-neutral-500">{players.length}/{max}</span>
          </h2>
          <p className="text-xs tabular-nums text-neutral-500">
            <span className="font-semibold text-sky-600">A {countA}</span> ·{" "}
            <span className="font-semibold text-orange-600">B {countB}</span>
            {unassigned > 0 && <> · {unassigned} unassigned</>}
          </p>
        </div>

        {error && <p className="mb-2 text-sm text-red-600">{error}</p>}

        {players.length === 0 ? (
          <p className="text-sm text-neutral-500">Nobody registered yet.</p>
        ) : (
          <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
            {players.map((r, i) => (
              <li key={r.player_id} className="flex items-center gap-2 py-1.5 pl-3 pr-1">
                <span className="w-5 shrink-0 text-xs tabular-nums text-neutral-400">{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-medium">{r.name}</span>
                <div className="flex shrink-0 gap-1" role="group" aria-label={`Team for ${r.name}`}>
                  <TeamButton team="A" active={r.team === "A"} onClick={() => toggleTeam(r, "A")} />
                  <TeamButton team="B" active={r.team === "B"} onClick={() => toggleTeam(r, "B")} />
                </div>
                <RemoveButton name={r.name} onClick={() => remove(r)} />
              </li>
            ))}
          </ul>
        )}
      </section>

      {waitlist.length > 0 && (
        <section>
          <h2 className="mb-2 text-lg font-bold">
            Waitlist <span className="font-normal text-neutral-500">{waitlist.length}</span>
          </h2>
          <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
            {waitlist.map((r, i) => (
              <li key={r.player_id} className="flex items-center gap-2 py-1.5 pl-3 pr-1">
                <span className="w-5 shrink-0 text-xs tabular-nums text-neutral-400">#{i + 1}</span>
                <span className="min-w-0 flex-1 truncate font-medium text-neutral-500">{r.name}</span>
                <RemoveButton name={r.name} onClick={() => remove(r)} />
              </li>
            ))}
          </ul>
          <p className="mt-1 text-xs text-neutral-500">
            When someone leaves, #1 moves up automatically.
          </p>
        </section>
      )}

      {children}

      <section className="rounded-2xl border border-red-200 p-4 dark:border-red-900">
        <h2 className="font-bold text-red-700 dark:text-red-400">Cancel match</h2>
        <p className="mb-3 text-sm text-neutral-500">It stays in the history as cancelled.</p>
        <button
          onClick={cancel}
          className="min-h-11 w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white"
        >
          Cancel this match
        </button>
      </section>
    </div>
  );
}

function TeamButton({ team, active, onClick }) {
  const colors =
    team === "A"
      ? active
        ? "bg-sky-600 text-white border-sky-600"
        : "text-sky-700 border-sky-200 dark:text-sky-300 dark:border-sky-900"
      : active
        ? "bg-orange-500 text-white border-orange-500"
        : "text-orange-700 border-orange-200 dark:text-orange-300 dark:border-orange-900";
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={`h-11 w-11 rounded-xl border text-sm font-bold transition-colors ${colors}`}
    >
      {team}
    </button>
  );
}

function RemoveButton({ name, onClick }) {
  return (
    <button
      onClick={onClick}
      aria-label={`Remove ${name}`}
      className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-xl text-neutral-400 active:bg-red-50 active:text-red-600 dark:active:bg-red-950"
    >
      ×
    </button>
  );
}
