import { cache } from "react";
import { supabase } from "@/lib/supabase";
import { isUuid } from "@/lib/uuid";

/**
 * @typedef {import('@/lib/types').Match & { registered: number }} MatchWithCount
 */

// `registrations(count)` asks Supabase to count the related rows in the same
// request, so we don't need a second query per match.
const SELECT = "*, registrations(count)";

/** @returns {MatchWithCount} */
function withCount(row) {
  const { registrations, ...match } = row;
  return { ...match, registered: registrations?.[0]?.count ?? 0 };
}

/** @returns {Promise<MatchWithCount[]>} */
export async function getUpcomingMatches() {
  const { data, error } = await supabase
    .from("matches")
    .select(SELECT)
    .eq("status", "upcoming")
    .order("starts_at", { ascending: true });

  if (error) throw new Error(`Could not load upcoming matches: ${error.message}`);
  return data.map(withCount);
}

/** @returns {Promise<MatchWithCount[]>} */
export async function getPastMatches(limit = 20) {
  const { data, error } = await supabase
    .from("matches")
    .select(SELECT)
    .in("status", ["played", "cancelled"])
    .order("starts_at", { ascending: false })
    .limit(limit);

  if (error) throw new Error(`Could not load past matches: ${error.message}`);
  return data.map(withCount);
}

/**
 * @typedef {Object} DetailRegistration
 * @property {string} player_id
 * @property {string} name
 * @property {'A' | 'B' | null} team
 * @property {string} created_at
 */

/**
 * One match with its registrations (+ names) and stats.
 * Wrapped in React's cache(): the page and generateMetadata share ONE query per request.
 * @type {(id: string) => Promise<(import('@/lib/types').Match & {
 *   registrations: DetailRegistration[],
 *   stats: Array<{ player_id: string, goals: number, assists: number }>,
 * }) | null>}
 */
export const getMatchDetail = cache(async (id) => {
  if (!isUuid(id)) return null;
  const { data, error } = await supabase
    .from("matches")
    .select("*, registrations(player_id, team, created_at, players(name)), match_stats(player_id, goals, assists)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load the match: ${error.message}`);
  if (!data) return null;

  const { registrations, match_stats, ...match } = data;
  return {
    ...match,
    stats: match_stats,
    registrations: registrations.map((r) => ({
      player_id: r.player_id,
      name: r.players?.name ?? "?",
      team: r.team,
      created_at: r.created_at,
    })),
  };
});
