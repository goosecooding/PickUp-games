"use client";

import { useState, useTransition } from "react";
import { deletePlayer, deleteUnusedPlayers } from "./actions";

/** @param {{ players: import('@/lib/admin-data').PlayerOverview[] }} props */
export function PlayersManager({ players }) {
  const [query, setQuery] = useState("");
  const [message, setMessage] = useState(/** @type {{ type: 'error' | 'ok', text: string } | null} */ (null));
  const [pendingId, setPendingId] = useState(/** @type {string | null} */ (null));
  const [isPending, startTransition] = useTransition();

  const unused = players.filter((p) => p.played === 0 && p.upcoming === 0);
  const q = query.trim().toLowerCase();
  const shown = q ? players.filter((p) => p.name.toLowerCase().includes(q)) : players;

  function run(id, action) {
    setMessage(null);
    setPendingId(id);
    startTransition(async () => {
      try {
        const result = await action();
        if (result?.error) setMessage({ type: "error", text: result.error });
        else if (result?.deleted !== undefined)
          setMessage({ type: "ok", text: `Removed ${result.deleted} unused name${result.deleted === 1 ? "" : "s"}.` });
      } catch {
        setMessage({ type: "error", text: "Something went wrong. Are you still logged in?" });
      } finally {
        setPendingId(null);
      }
    });
  }

  function removeOne(player) {
    const warning =
      player.upcoming > 0
        ? `Remove ${player.name}? They will also be removed from ${player.upcoming} upcoming match${player.upcoming === 1 ? "" : "es"}.`
        : `Remove ${player.name}?`;
    if (confirm(warning)) run(player.id, () => deletePlayer(player.id));
  }

  function removeUnused() {
    if (confirm(`Remove ${unused.length} name${unused.length === 1 ? "" : "s"} that never played and aren't registered anywhere?`)) {
      run("unused", deleteUnusedPlayers);
    }
  }

  return (
    <section>
      <div className="mb-3 flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">Players <span className="font-normal text-neutral-500">({players.length})</span></h2>
      </div>

      <button
        onClick={removeUnused}
        disabled={unused.length === 0 || isPending}
        className="mb-3 min-h-11 w-full rounded-xl border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700 disabled:opacity-40 dark:border-red-900 dark:bg-red-950 dark:text-red-300"
      >
        {pendingId === "unused"
          ? "Removing…"
          : unused.length === 0
            ? "No unused names"
            : `Remove ${unused.length} unused name${unused.length === 1 ? "" : "s"}`}
      </button>

      {message && (
        <p className={`mb-3 text-sm ${message.type === "error" ? "text-red-600" : "text-emerald-600"}`}>{message.text}</p>
      )}

      <input
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder="Search players"
        className="mb-2 w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-base outline-none focus:border-sky-500 dark:border-neutral-700 dark:bg-neutral-900"
      />

      <ul className="divide-y divide-neutral-200 rounded-2xl border border-neutral-200 bg-white dark:divide-neutral-800 dark:border-neutral-800 dark:bg-neutral-900">
        {shown.length === 0 && <li className="px-4 py-3 text-sm text-neutral-500">No players.</li>}
        {shown.map((p) => (
          <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium">{p.name}</p>
              <p className="text-xs text-neutral-500">
                {p.played > 0 && `Played ${p.played} · `}
                {p.upcoming > 0 ? `In ${p.upcoming} upcoming` : p.played === 0 ? "Unused" : "Not registered"}
              </p>
            </div>
            {p.played > 0 ? (
              <span className="shrink-0 text-xs text-neutral-400" title="Has match history">🛡️ kept</span>
            ) : (
              <button
                onClick={() => removeOne(p)}
                disabled={isPending}
                className="min-h-11 shrink-0 rounded-lg px-3 text-sm font-medium text-red-600 active:bg-red-50 disabled:opacity-40 dark:active:bg-red-950"
              >
                {pendingId === p.id ? "…" : "Remove"}
              </button>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
