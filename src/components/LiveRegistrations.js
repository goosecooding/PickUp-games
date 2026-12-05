"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import { rosterStatus } from "@/lib/roster";
import { usePlayer } from "@/components/PlayerProvider";

// One realtime channel per page (the "radio station"). Counters and buttons
// read the live registrations from this context (the "receivers").

/** @typedef {{ player_id: string, created_at: string, team: 'A' | 'B' | null, name: string }} LiveReg */

const LiveContext = createContext({
  /** @type {Record<string, LiveReg[]> | null} null until the first client fetch */
  regs: null,
  refetch: async () => {},
});

/** @param {{ matchIds: string[], children: React.ReactNode }} props */
export function LiveRegistrationsProvider({ matchIds, children }) {
  const [regs, setRegs] = useState(/** @type {Record<string, LiveReg[]> | null} */ (null));
  const refetchRef = useRef(async () => {});
  const idsKey = [...matchIds].sort().join(",");

  useEffect(() => {
    const ids = idsKey ? idsKey.split(",") : [];
    if (ids.length === 0) return;
    let cancelled = false;

    // Refetch instead of doing +1/-1 maths on events: DELETE events can't be
    // filtered by match_id and only carry the primary key.
    async function refetch() {
      const { data, error } = await supabase
        .from("registrations")
        .select("match_id, player_id, created_at, team, players(name)")
        .in("match_id", ids)
        .order("created_at");
      if (error || cancelled) return;

      /** @type {Record<string, LiveReg[]>} */
      const next = Object.fromEntries(ids.map((id) => [id, []]));
      for (const r of data) {
        next[r.match_id].push({
          player_id: r.player_id,
          created_at: r.created_at,
          team: r.team,
          name: r.players?.name ?? "?",
        });
      }
      setRegs(next);
    }
    refetchRef.current = refetch;
    refetch(); // we also need *who* is registered, which the server didn't send

    const channel = supabase
      .channel(`registrations:${idsKey}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "registrations" }, refetch)
      .subscribe();

    // Phones kill the websocket when the screen sleeps: catch up when the user comes back.
    const onVisible = () => document.visibilityState === "visible" && refetch();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      supabase.removeChannel(channel);
    };
  }, [idsKey]);

  const refetch = useCallback(() => refetchRef.current(), []);

  return <LiveContext value={{ regs, refetch }}>{children}</LiveContext>;
}

export function useLiveRegistrations(matchId) {
  const { regs, refetch } = useContext(LiveContext);
  return { list: regs ? (regs[matchId] ?? []) : null, refetch };
}

/** "7/10" + progress bar. `initial` is the server-rendered count used until the live data arrives. */
export function LiveCounter({ matchId, initial, max }) {
  const { list } = useLiveRegistrations(matchId);
  const count = list ? list.length : initial;
  const inCount = Math.min(count, max);
  const waiting = Math.max(count - max, 0);
  const full = count >= max;

  return (
    <div className="flex shrink-0 flex-col items-end gap-1">
      <p className="text-sm font-semibold tabular-nums">
        <span className={full ? "text-emerald-600 dark:text-emerald-400" : ""}>
          {inCount}/{max}
        </span>
        {waiting > 0 && (
          <span className="ml-1 text-xs font-normal text-neutral-500">+{waiting} waiting</span>
        )}
      </p>
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
        <div
          className={`h-full rounded-full transition-[width] duration-500 ${
            full ? "bg-emerald-500" : "bg-sky-500"
          }`}
          style={{ width: `${(inCount / max) * 100}%` }}
        />
      </div>
    </div>
  );
}

/** Join / leave button with waitlist awareness. */
export function RegisterButton({ matchId, max }) {
  const { list, refetch } = useLiveRegistrations(matchId);
  const { player, openPicker, forgetPlayer } = usePlayer();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const loading = list === null || player === undefined;
  const status = !loading && player ? rosterStatus(list, max, player.id) : null;
  const full = list !== null && list.length >= max;

  async function join() {
    setError("");
    const who = player ?? (await openPicker()); // opens the picker and waits for a name
    if (!who) return;
    setBusy(true);
    const { error } = await supabase.from("registrations").insert({ match_id: matchId, player_id: who.id });
    if (error && error.code === "23503") {
      // foreign key: the saved player no longer exists in the database
      forgetPlayer();
      setError("Your saved name was removed. Pick your name again.");
    } else if (error?.code === "P0001") {
      // raised by the registrations_only_upcoming trigger
      setError("Registrations are closed for this match.");
    } else if (error && error.code !== "23505") {
      // 23505 = already registered (double tap): not a real error
      setError("Couldn't register. Check your connection and try again.");
    }
    await refetch();
    setBusy(false);
  }

  async function leave() {
    if (!player) return;
    if (!confirm("Leave this match? If it's full, you'll lose your spot.")) return;
    setError("");
    setBusy(true);
    const { error } = await supabase
      .from("registrations")
      .delete()
      .match({ match_id: matchId, player_id: player.id });
    if (error?.code === "P0001") setError("This match is closed, you can't leave it anymore.");
    else if (error) setError("Couldn't unregister. Try again.");
    await refetch();
    setBusy(false);
  }

  const base = "w-full rounded-xl py-2.5 text-sm font-semibold transition disabled:opacity-50";

  let button;
  if (loading) {
    button = <div className="h-10 w-full animate-pulse rounded-xl bg-neutral-200 dark:bg-neutral-800" />;
  } else if (status?.status === "in") {
    button = (
      <button onClick={leave} disabled={busy} className={`${base} bg-emerald-50 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300`}>
        ✓ You&apos;re in · <span className="underline">Leave</span>
      </button>
    );
  } else if (status?.status === "waitlist") {
    button = (
      <button onClick={leave} disabled={busy} className={`${base} bg-amber-50 text-amber-700 dark:bg-amber-950 dark:text-amber-300`}>
        Waitlist #{status.position} · <span className="underline">Leave</span>
      </button>
    );
  } else {
    button = (
      <button
        onClick={join}
        disabled={busy}
        className={`${base} ${full ? "bg-neutral-800 text-white dark:bg-neutral-200 dark:text-neutral-900" : "bg-sky-600 text-white"}`}
      >
        {busy ? "…" : full ? "Join waitlist" : "I'm in"}
      </button>
    );
  }

  return (
    <div>
      {button}
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
