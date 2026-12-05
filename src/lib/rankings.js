import { cacheLife, cacheTag } from "next/cache";
import { supabase } from "@/lib/supabase";

/**
 * @typedef {Object} RankingRow
 * @property {string} player_id
 * @property {string} name
 * @property {number} matches_played
 * @property {number} goals     points for basketball
 * @property {number} assists
 */

/**
 * Totals per player and sport, from the `player_rankings` SQL view.
 * Cached: rankings only change when the admin finishes/edits a match,
 * and finishMatch() calls updateTag("rankings") to throw this cache away.
 * @returns {Promise<{ football: RankingRow[], basketball: RankingRow[] }>}
 */
export async function getRankings() {
  "use cache";
  cacheLife("hours");
  cacheTag("rankings");

  const { data, error } = await supabase
    .from("player_rankings")
    .select("player_id, name, sport, matches_played, goals, assists");
  // Throw (never return an error object): errors must not be cached.
  if (error) throw new Error(`Could not load rankings: ${error.message}`);

  const result = { football: [], basketball: [] };
  for (const { sport, ...row } of data) result[sport]?.push(row);
  return result;
}
