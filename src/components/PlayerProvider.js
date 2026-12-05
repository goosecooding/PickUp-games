"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";
import { supabase } from "@/lib/supabase";

/** @typedef {{ id: string, name: string }} PickedPlayer */

// ---------- localStorage "store" ----------
// useSyncExternalStore needs: subscribe, getSnapshot (browser), getServerSnapshot (server).

const KEY = "pickup:player";
const listeners = new Set();

function subscribe(callback) {
  listeners.add(callback);
  const onStorage = (e) => e.key === KEY && callback(); // another tab changed it
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", onStorage);
  };
}
function getSnapshot() {
  try {
    return localStorage.getItem(KEY); // string | null
  } catch {
    return null; // private mode / storage blocked
  }
}
function getServerSnapshot() {
  return undefined; // "don't know yet" — the server can't read localStorage
}
function writePlayer(player) {
  if (player) localStorage.setItem(KEY, JSON.stringify({ id: player.id, name: player.name }));
  else localStorage.removeItem(KEY);
  listeners.forEach((l) => l());
}
function parse(raw) {
  if (raw === undefined) return undefined;
  try {
    const p = JSON.parse(raw);
    return p?.id && p?.name ? p : null;
  } catch {
    return null;
  }
}

// ---------- context ----------

/**
 * @typedef {Object} PlayerContextValue
 * @property {PickedPlayer | null | undefined} player  undefined = not loaded yet (server / first paint)
 * @property {() => Promise<PickedPlayer | null>} openPicker  resolves when the user picks (or null if closed)
 * @property {() => void} forgetPlayer
 */

const PlayerContext = createContext(/** @type {PlayerContextValue | null} */ (null));

export function PlayerProvider({ children }) {
  const raw = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const player = useMemo(() => parse(raw), [raw]);

  // When open, holds the `resolve` of the promise returned by openPicker().
  const [picker, setPicker] = useState(/** @type {null | { resolve: Function }} */ (null));

  const openPicker = useCallback(
    () => new Promise((resolve) => setPicker({ resolve })),
    []
  );
  const forgetPlayer = useCallback(() => writePlayer(null), []);

  // If the admin removed this name, forget it instead of showing a ghost player.
  const playerId = player?.id;
  useEffect(() => {
    if (!playerId) return;
    let cancelled = false;
    supabase
      .from("players")
      .select("id")
      .eq("id", playerId)
      .maybeSingle()
      .then(({ data, error }) => {
        if (!cancelled && !error && !data) writePlayer(null);
      });
    return () => {
      cancelled = true;
    };
  }, [playerId]);

  function handleDone(picked) {
    if (picked) writePlayer(picked);
    picker?.resolve(picked ?? null);
    setPicker(null);
  }

  const value = useMemo(
    () => ({ player, openPicker, forgetPlayer }),
    [player, openPicker, forgetPlayer]
  );

  return (
    <PlayerContext value={value}>
      {children}
      {picker && <PlayerPicker currentId={player?.id} onDone={handleDone} />}
    </PlayerContext>
  );
}

export function usePlayer() {
  const ctx = useContext(PlayerContext);
  if (!ctx) throw new Error("usePlayer must be used inside <PlayerProvider>");
  return ctx;
}

// ---------- "Playing as Wafik · change" ----------

export function PlayerBar() {
  const { player, openPicker } = usePlayer();

  if (player === undefined) {
    return <div className="h-5 w-28 animate-pulse rounded bg-neutral-200 dark:bg-neutral-800" />;
  }

  return (
    <button
      onClick={openPicker}
      className="flex min-h-11 min-w-0 items-center gap-1 text-sm text-neutral-600 dark:text-neutral-400"
    >
      {player ? (
        <>
          {/* "Playing as" is hidden on the narrowest phones (< 360px) to leave room for the name */}
          <span className="hidden shrink-0 min-[360px]:inline">Playing as</span>
          <span className="truncate font-semibold text-foreground">{player.name}</span>
          <span className="shrink-0 text-sky-600 dark:text-sky-400">· change</span>
        </>
      ) : (
        <span className="font-medium text-sky-600 dark:text-sky-400">Who are you?</span>
      )}
    </button>
  );
}

// ---------- the picker (bottom sheet) ----------

function PlayerPicker({ currentId, onDone }) {
  const [players, setPlayers] = useState(/** @type {PickedPlayer[] | null} */ (null));
  const [query, setQuery] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  const close = useEffectEvent(() => onDone(null));

  useEffect(() => {
    let cancelled = false;
    supabase
      .from("players")
      .select("id, name")
      .order("name")
      .then(({ data, error }) => {
        if (cancelled) return;
        if (error) setError("Couldn't load players. Check your connection.");
        else setPlayers(data);
      });
    const onKey = (e) => e.key === "Escape" && close();
    window.addEventListener("keydown", onKey);
    // Stop the page behind the sheet from scrolling.
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      cancelled = true;
      window.removeEventListener("keydown", onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  const q = query.trim().replace(/\s+/g, " ");
  const filtered = (players ?? []).filter((p) => p.name.toLowerCase().includes(q.toLowerCase()));
  const exactMatch = (players ?? []).some((p) => p.name.toLowerCase() === q.toLowerCase());
  const canAdd = q.length >= 2 && q.length <= 20 && !exactMatch && players !== null;

  async function addPlayer() {
    setSaving(true);
    setError("");
    const { data, error } = await supabase.from("players").insert({ name: q }).select("id, name").single();
    setSaving(false);
    if (error) {
      // 23505 = unique violation: someone added the same name in the meantime.
      setError(error.code === "23505" ? "That name already exists, pick it from the list." : error.message);
      return;
    }
    onDone(data);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center">
      <button
        aria-label="Close"
        className="absolute inset-0 bg-black/40"
        onClick={() => onDone(null)}
      />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="picker-title"
        className="relative flex max-h-[85dvh] w-full max-w-md flex-col rounded-t-3xl bg-white p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:rounded-3xl dark:bg-neutral-900"
      >
        <h2 id="picker-title" className="text-lg font-bold">Who are you?</h2>
        <p className="mb-3 text-sm text-neutral-500">Pick your name, or add it if you&apos;re new.</p>

        <input
          autoFocus
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && canAdd && !saving && addPlayer()}
          placeholder="Search or type a new name"
          maxLength={20}
          className="mb-3 w-full rounded-xl border border-neutral-300 bg-transparent px-4 py-3 text-base outline-none focus:border-sky-500 dark:border-neutral-700"
        />

        <ul className="-mx-2 min-h-24 flex-1 overflow-y-auto">
          {players === null && !error && <li className="px-2 py-3 text-sm text-neutral-500">Loading…</li>}
          {filtered.map((p) => (
            <li key={p.id}>
              <button
                onClick={() => onDone(p)}
                className="flex w-full items-center justify-between rounded-xl px-3 py-3 text-left active:bg-neutral-100 dark:active:bg-neutral-800"
              >
                <span className="font-medium">{p.name}</span>
                {p.id === currentId && <span className="text-sm text-sky-600">current</span>}
              </button>
            </li>
          ))}
          {players !== null && filtered.length === 0 && q === "" && (
            <li className="px-2 py-3 text-sm text-neutral-500">No players yet. Type your name above.</li>
          )}
        </ul>

        {error && <p className="mt-2 text-sm text-red-600">{error}</p>}

        {canAdd && (
          <button
            onClick={addPlayer}
            disabled={saving}
            className="mt-3 w-full rounded-xl bg-sky-600 py-3 font-semibold text-white disabled:opacity-50"
          >
            {saving ? "Adding…" : `Add “${q}”`}
          </button>
        )}
      </div>
    </div>
  );
}
