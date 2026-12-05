import "server-only";
import { supabaseAdmin } from "@/lib/supabase-admin";
import { isUuid } from "@/lib/uuid";

/**
 * @typedef {Object} PlayerOverview
 * @property {string} id
 * @property {string} name
 * @property {number} upcoming  registrations in upcoming matches
 * @property {number} played    matches with stats (history: protected)
 */

/**
 * Every player with how "in use" they are. Only call after isAdmin().
 * @returns {Promise<PlayerOverview[]>}
 */
export async function getPlayersOverview() {
  const [players, regs, stats] = await Promise.all([
    supabaseAdmin.from("players").select("id, name").order("name"),
    supabaseAdmin.from("registrations").select("player_id, matches!inner(status)").eq("matches.status", "upcoming"),
    supabaseAdmin.from("match_stats").select("player_id"),
  ]);
  const error = players.error || regs.error || stats.error;
  if (error) throw new Error(`Could not load players: ${error.message}`);

  const tally = (rows) => {
    const counts = {};
    for (const r of rows) counts[r.player_id] = (counts[r.player_id] ?? 0) + 1;
    return counts;
  };
  const upcoming = tally(regs.data);
  const played = tally(stats.data);

  return players.data.map((p) => ({
    id: p.id,
    name: p.name,
    upcoming: upcoming[p.id] ?? 0,
    played: played[p.id] ?? 0,
  }));
}

export { isUuid };

/**
 * Upcoming matches with how many players are registered / assigned to a team.
 * @returns {Promise<Array<import('@/lib/types').Match & { registered: number, assigned: number }>>}
 */
export async function getAdminUpcomingMatches() {
  const { data, error } = await supabaseAdmin
    .from("matches")
    .select("*, registrations(team)")
    .eq("status", "upcoming")
    .order("starts_at");
  if (error) throw new Error(`Could not load matches: ${error.message}`);

  return data.map(({ registrations, ...match }) => ({
    ...match,
    registered: registrations.length,
    assigned: registrations.filter((r) => r.team).length,
  }));
}

/** Distinct locations already used, for the "location" suggestions. */
export async function getKnownLocations() {
  const { data, error } = await supabaseAdmin
    .from("matches")
    .select("location")
    .not("location", "is", null)
    .order("starts_at", { ascending: false })
    .limit(200);
  if (error) return [];
  return [...new Set(data.map((m) => m.location.trim()).filter(Boolean))].slice(0, 20);
}

/**
 * @typedef {Object} AdminRegistration
 * @property {string} player_id
 * @property {string} name
 * @property {'A' | 'B' | null} team
 * @property {string} created_at
 */

/**
 * One match with its registrations (and player names) and its stats sheet.
 * @param {string} id
 * @returns {Promise<(import('@/lib/types').Match & {
 *   registrations: AdminRegistration[],
 *   stats: Array<{ player_id: string, goals: number, assists: number }>,
 * }) | null>}
 */
export async function getMatchForAdmin(id) {
  if (!isUuid(id)) return null;
  const { data, error } = await supabaseAdmin
    .from("matches")
    .select("*, registrations(player_id, team, created_at, players(name)), match_stats(player_id, goals, assists)")
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error(`Could not load match: ${error.message}`);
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
}

/**
 * Most recent played matches, so the admin can reopen one and fix the result.
 * @returns {Promise<import('@/lib/types').Match[]>}
 */
export async function getAdminPlayedMatches(limit = 30) {
  const { data, error } = await supabaseAdmin
    .from("matches")
    .select("*")
    .eq("status", "played")
    .order("starts_at", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Could not load played matches: ${error.message}`);
  return data;
}
