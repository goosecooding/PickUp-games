"use server";

// Every function here is a PUBLIC POST endpoint (anyone can call it, not only
// our UI), so each admin action starts with requireAdmin().

import { refresh, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import {
  checkPassword,
  createAdminSession,
  destroyAdminSession,
  requireAdmin,
} from "@/lib/admin-auth";
import { getMatchForAdmin, getPlayersOverview, isUuid } from "@/lib/admin-data";
import { splitRoster } from "@/lib/roster";
import { supabaseAdmin } from "@/lib/supabase-admin";

// ---------- auth ----------

export async function login(_prevState, formData) {
  if (!checkPassword(formData.get("password"))) {
    // Slow down password guessing.
    await new Promise((r) => setTimeout(r, 1000));
    return { error: "Wrong password." };
  }
  await createAdminSession();
  redirect("/admin");
}

export async function logout() {
  await destroyAdminSession();
  redirect("/admin");
}

// ---------- players cleanup ----------

/** @param {string} playerId */
export async function deletePlayer(playerId) {
  await requireAdmin();
  if (typeof playerId !== "string") return { error: "Invalid player." };

  // Players with stats are history: deleting them would cascade-delete their
  // match_stats and change the rankings. Re-checked here, not only in the UI.
  const { count, error: countError } = await supabaseAdmin
    .from("match_stats")
    .select("*", { count: "exact", head: true })
    .eq("player_id", playerId);
  if (countError) return { error: "Could not check the player's history." };
  if (count > 0) return { error: "This player has played matches, so they can't be removed." };

  const { error } = await supabaseAdmin.from("players").delete().eq("id", playerId);
  if (error) return { error: "Could not remove the player." };

  refresh();
  return { ok: true };
}

/** Removes every player who never played and isn't registered for an upcoming match. */
export async function deleteUnusedPlayers() {
  await requireAdmin();

  const players = await getPlayersOverview();
  const ids = players.filter((p) => p.played === 0 && p.upcoming === 0).map((p) => p.id);
  if (ids.length === 0) return { ok: true, deleted: 0 };

  const { error } = await supabaseAdmin.from("players").delete().in("id", ids);
  if (error) return { error: "Could not remove the players." };

  refresh();
  return { ok: true, deleted: ids.length };
}

// ---------- matches ----------

const SPORTS = ["football", "basketball"];
const DATETIME_LOCAL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

export async function createMatch(_prevState, formData) {
  await requireAdmin();

  const values = {
    sport: String(formData.get("sport") ?? ""),
    startsAt: String(formData.get("starts_at") ?? ""),
    location: String(formData.get("location") ?? "").trim().replace(/\s+/g, " "),
    maxPlayers: String(formData.get("max_players") ?? ""),
  };
  const fail = (error) => ({ error, values }); // send values back so the form keeps them

  // Never trust the form: anyone can POST anything to this action.
  if (!SPORTS.includes(values.sport)) return fail("Pick a sport.");
  if (!DATETIME_LOCAL_RE.test(values.startsAt)) return fail("Pick a date and time.");
  // datetime-local has no timezone: it's Algeria time (UTC+1, no daylight saving).
  const startsAt = new Date(`${values.startsAt}:00+01:00`);
  if (Number.isNaN(startsAt.getTime())) return fail("Invalid date.");
  if (values.location.length > 60) return fail("Location is too long (60 characters max).");
  const max = Number(values.maxPlayers);
  if (!Number.isInteger(max) || max < 2 || max > 50) return fail("Max players must be between 2 and 50.");

  const { error } = await supabaseAdmin.from("matches").insert({
    sport: values.sport,
    starts_at: startsAt.toISOString(),
    location: values.location || null,
    max_players: max,
  });
  if (error) return fail("Could not create the match.");

  refresh();
  return { ok: true };
}

/** Loads a match and makes sure it can still be edited. */
async function getEditableMatch(matchId) {
  if (!isUuid(matchId)) return { error: "Invalid match." };
  const { data, error } = await supabaseAdmin.from("matches").select("id, status").eq("id", matchId).maybeSingle();
  if (error) return { error: "Could not load the match." };
  if (!data) return { error: "Match not found." };
  if (data.status !== "upcoming") return { error: `This match is ${data.status}, it can't be changed.` };
  return { match: data };
}

/**
 * @param {string} matchId
 * @param {string} playerId
 * @param {'A' | 'B' | null} team  null = unassign
 */
export async function setTeam(matchId, playerId, team) {
  await requireAdmin();
  if (!isUuid(playerId) || ![null, "A", "B"].includes(team)) return { error: "Invalid request." };
  const { error: matchError } = await getEditableMatch(matchId);
  if (matchError) return { error: matchError };

  const { error } = await supabaseAdmin
    .from("registrations")
    .update({ team })
    .match({ match_id: matchId, player_id: playerId });
  if (error) return { error: "Could not save the team." };

  refresh();
  return { ok: true };
}

export async function removeRegistration(matchId, playerId) {
  await requireAdmin();
  if (!isUuid(playerId)) return { error: "Invalid request." };
  const { error: matchError } = await getEditableMatch(matchId);
  if (matchError) return { error: matchError };

  const { error } = await supabaseAdmin
    .from("registrations")
    .delete()
    .match({ match_id: matchId, player_id: playerId });
  if (error) return { error: "Could not remove the player." };

  refresh();
  return { ok: true };
}

export async function cancelMatch(matchId) {
  await requireAdmin();
  const { error: matchError } = await getEditableMatch(matchId);
  if (matchError) return { error: matchError };

  const { error } = await supabaseAdmin
    .from("matches")
    .update({ status: "cancelled" })
    .eq("id", matchId)
    .eq("status", "upcoming");
  if (error) return { error: "Could not cancel the match." };

  redirect("/admin");
}

// ---------- finish a match ----------

const MAX_SCORE = 300;
const MAX_STAT = 200; // basketball points can be high

const isCount = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;

/**
 * Saves the final score + every player's stats and marks the match as played.
 * Also used to EDIT a played match. Runs as one transaction (finish_match SQL function).
 * @param {string} matchId
 * @param {{ scoreA: number, scoreB: number, stats: Array<{ player_id: string, goals: number, assists: number }> }} result
 */
export async function finishMatch(matchId, result) {
  await requireAdmin();

  const match = await getMatchForAdmin(matchId);
  if (!match) return { error: "Match not found." };
  if (match.status === "cancelled") return { error: "This match is cancelled." };

  const { scoreA, scoreB, stats } = result ?? {};
  if (!isCount(scoreA, MAX_SCORE) || !isCount(scoreB, MAX_SCORE)) return { error: "Invalid score." };
  if (!Array.isArray(stats)) return { error: "Invalid stats." };

  // The stats sheet must cover exactly the players who played (not the waitlist),
  // and every one of them needs a team.
  const { players } = splitRoster(match.registrations, match.max_players);
  if (players.length === 0) return { error: "Nobody played in this match." };
  const noTeam = players.filter((p) => !p.team);
  if (noTeam.length > 0) return { error: `Assign a team to: ${noTeam.map((p) => p.name).join(", ")}.` };

  const expected = new Set(players.map((p) => p.player_id));
  const seen = new Set();
  for (const s of stats) {
    if (!expected.has(s?.player_id) || seen.has(s.player_id)) return { error: "The player list changed. Reload the page." };
    if (!isCount(s.goals, MAX_STAT) || !isCount(s.assists, MAX_STAT)) return { error: "Invalid stats." };
    seen.add(s.player_id);
  }
  if (seen.size !== expected.size) return { error: "The player list changed. Reload the page." };

  const { error } = await supabaseAdmin.rpc("finish_match", {
    p_match_id: matchId,
    p_score_a: scoreA,
    p_score_b: scoreB,
    p_stats: stats.map(({ player_id, goals, assists }) => ({ player_id, goals, assists })),
  });
  if (error) {
    // PGRST202 = function not found: the SQL hasn't been run yet.
    if (error.code === "PGRST202") return { error: "The finish_match SQL function is missing in Supabase." };
    return { error: "Could not save the result." };
  }

  updateTag("rankings"); // the cached rankings are now outdated
  refresh();
  return { ok: true };
}
