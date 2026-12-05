"use client";

import { useCallback, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { SPORTS } from "@/lib/format";
import { usePlayer } from "@/components/PlayerProvider";
import { RankingsIntro } from "./RankingsIntro";

/** @typedef {import('@/lib/rankings').RankingRow} RankingRow */

// Each sort: the main value, then tie-breakers.
const SORTS = {
  goals: { value: (r) => r.goals, then: [(r) => r.assists] },
  assists: { value: (r) => r.assists, then: [(r) => r.goals] },
  contributions: { value: (r) => r.goals + r.assists, then: [(r) => r.goals] },
};

function sortRows(rows, sortKey) {
  const { value, then } = SORTS[sortKey];
  const keys = [value, ...then];
  return [...rows].sort((a, b) => {
    for (const k of keys) if (k(b) !== k(a)) return k(b) - k(a);
    // Same numbers: fewer matches played ranks higher (more efficient), then by name.
    return a.matches_played - b.matches_played || a.name.localeCompare(b.name);
  });
}

/** Players with the same main value share a rank: 1, 2, 2, 4… */
function withRanks(sorted, sortKey) {
  const value = SORTS[sortKey].value;
  let rank = 0;
  return sorted.map((row, i) => {
    if (i === 0 || value(sorted[i - 1]) !== value(row)) rank = i + 1;
    return { row, rank };
  });
}

const MEDALS = { 1: "🥇", 2: "🥈", 3: "🥉" };

/** @param {{ data: { football: RankingRow[], basketball: RankingRow[] } }} props */
export function RankingsTable({ data }) {
  // Start on football, unless only basketball has been played.
  const [sport, setSport] = useState(/** @type {'football' | 'basketball'} */ (
    data.football.length === 0 && data.basketball.length > 0 ? "basketball" : "football"
  ));
  const [sortKey, setSortKey] = useState(/** @type {keyof typeof SORTS} */ ("goals"));
  const { player } = usePlayer();

  // G+A leader of the selected sport (same order as the "G+A" ranking).
  const leader = sortRows(data[sport], "contributions")[0] ?? null;

  // The intro plays once when the page opens (if there is a leader).
  const [showIntro, setShowIntro] = useState(leader !== null);
  const leaderCardRef = useRef(null);
  const tableRef = useRef(null);
  const endIntro = useCallback(() => setShowIntro(false), []);

  // After the intro, and on every sport/sort change: the leader card pops and
  // the rows slide in one after another.
  useLayoutEffect(() => {
    if (showIntro || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = gsap.context(() => {
      gsap.from("[data-leader-card]", { scale: 0.92, opacity: 0, duration: 0.45, ease: "back.out(1.7)" });
      gsap.from("[data-leader-star]", { rotation: -120, scale: 0, duration: 0.6, ease: "back.out(2)", delay: 0.1 });
      gsap.from("tbody tr", { y: 14, opacity: 0, duration: 0.4, ease: "power2.out", stagger: 0.05, delay: 0.1 });
    }, tableRef);
    return () => ctx.revert();
  }, [showIntro, sport, sortKey]);

  const statLabel = SPORTS[sport].statLabel; // Goals / Points
  const short = sport === "basketball" ? "PTS" : "G";
  const sortOptions = [
    ["goals", statLabel],
    ["assists", "Assists"],
    ["contributions", `${short}+A`],
  ];
  const ranked = withRanks(sortRows(data[sport], sortKey), sortKey);

  const head = "py-2 text-center font-medium";
  const active = (key) => (sortKey === key ? "text-foreground font-bold" : "");

  return (
    <div ref={tableRef} className="flex flex-col gap-4">
      {showIntro && leader && (
        <RankingsIntro leader={leader} statLabel={statLabel} short={short} targetRef={leaderCardRef} onDone={endIntro} />
      )}

      {/* G+A leader card: the intro flies into this spot */}
      {leader && (
        <div
          ref={leaderCardRef}
          data-leader-card
          className={`flex items-center gap-3 rounded-2xl bg-gradient-to-r from-amber-100 to-amber-50 p-4 dark:from-amber-950/70 dark:to-neutral-900 ${
            showIntro ? "invisible" : ""
          }`}
        >
          <span data-leader-star className="inline-block text-4xl">⭐</span>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.2em] text-amber-700 dark:text-amber-400">
              {short}+A leader
            </p>
            <p className="truncate text-xl font-black">{leader.name}</p>
          </div>
          <div className="shrink-0 text-right">
            <p className="text-2xl font-black tabular-nums">{leader.goals + leader.assists}</p>
            <p className="text-[11px] text-neutral-500">
              {leader.goals} {short} · {leader.assists} A
            </p>
          </div>
        </div>
      )}

      {/* Sport tabs */}
      <div role="tablist" aria-label="Sport" className="grid grid-cols-2 gap-1 rounded-2xl bg-neutral-200 p-1 dark:bg-neutral-800">
        {Object.entries(SPORTS).map(([key, s]) => (
          <button
            key={key}
            role="tab"
            aria-selected={sport === key}
            onClick={() => setSport(key)}
            className={`min-h-11 rounded-xl text-sm font-semibold transition-colors ${
              sport === key ? "bg-white shadow-sm dark:bg-neutral-950" : "text-neutral-500"
            }`}
          >
            {s.icon} {s.label}
          </button>
        ))}
      </div>

      {/* Sort chips */}
      <div className="flex items-center gap-2" role="group" aria-label="Rank by">
        <span className="text-xs text-neutral-500">Rank by</span>
        {sortOptions.map(([key, label]) => (
          <button
            key={key}
            onClick={() => setSortKey(key)}
            aria-pressed={sortKey === key}
            className={`min-h-9 rounded-full border px-3 text-sm font-medium transition-colors ${
              sortKey === key
                ? "border-sky-600 bg-sky-600 text-white"
                : "border-neutral-300 text-neutral-600 dark:border-neutral-700 dark:text-neutral-400"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {ranked.length === 0 ? (
        <p className="rounded-2xl bg-neutral-100 p-6 text-center text-sm text-neutral-500 dark:bg-neutral-900">
          No {SPORTS[sport].label.toLowerCase()} matches played yet.
        </p>
      ) : (
        <table className="w-full table-fixed overflow-hidden rounded-2xl border border-neutral-200 bg-white text-left dark:border-neutral-800 dark:bg-neutral-900">
          <thead className="text-xs text-neutral-500">
            <tr className="border-b border-neutral-200 dark:border-neutral-800">
              <th className="w-10 py-2 pl-3 font-medium">#</th>
              <th className="py-2 font-medium">Player</th>
              <th className={`w-10 ${head} ${active("goals")}`} title={statLabel}>{short}</th>
              <th className={`w-10 ${head} ${active("assists")}`} title="Assists">A</th>
              <th className={`w-11 ${head} ${active("contributions")}`} title={`${statLabel} + assists`}>{short}+A</th>
              <th className={`w-10 pr-2 ${head}`} title="Matches played">MP</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-neutral-200 dark:divide-neutral-800">
            {ranked.map(({ row, rank }) => {
              const isMe = row.player_id === player?.id;
              const cell = (key) => `py-2.5 text-center tabular-nums ${sortKey === key ? "font-bold" : "text-neutral-600 dark:text-neutral-400"}`;
              return (
                <tr key={row.player_id} className={isMe ? "bg-sky-50 dark:bg-sky-950/50" : ""}>
                  <td className="py-2.5 pl-3 tabular-nums text-neutral-500">{MEDALS[rank] ?? rank}</td>
                  <td className="truncate py-2.5 pr-1 font-medium">
                    {row.name}
                    {isMe && <span className="ml-1 text-xs font-normal text-sky-600">(you)</span>}
                  </td>
                  <td className={cell("goals")}>{row.goals}</td>
                  <td className={cell("assists")}>{row.assists}</td>
                  <td className={cell("contributions")}>{row.goals + row.assists}</td>
                  <td className="py-2.5 pr-2 text-center tabular-nums text-neutral-500">{row.matches_played}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      )}
      <p className="text-xs text-neutral-500">
        {short} = {statLabel.toLowerCase()} · A = assists · MP = matches played. Ties: fewer matches played ranks higher.
      </p>
    </div>
  );
}
