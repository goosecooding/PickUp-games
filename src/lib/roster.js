// Waitlist logic. Nothing is stored as "in" or "waitlist": it's derived from
// sign-up order. The first `max` registrations (by created_at) are in.

/**
 * @typedef {{ player_id: string, created_at: string }} RegistrationLike
 */

/**
 * @template {RegistrationLike} T
 * @param {T[]} registrations
 * @param {number} max
 * @returns {{ players: T[], waitlist: T[] }}
 */
export function splitRoster(registrations, max) {
  const sorted = [...registrations].sort((a, b) => a.created_at.localeCompare(b.created_at));
  return { players: sorted.slice(0, max), waitlist: sorted.slice(max) };
}

/**
 * Where is this player in the queue?
 * @param {RegistrationLike[]} registrations
 * @param {number} max
 * @param {string} playerId
 * @returns {{ status: 'in' | 'waitlist' | 'out', position: number }}  position is 1-based within its group
 */
export function rosterStatus(registrations, max, playerId) {
  const { players, waitlist } = splitRoster(registrations, max);
  const inIndex = players.findIndex((r) => r.player_id === playerId);
  if (inIndex !== -1) return { status: "in", position: inIndex + 1 };
  const waitIndex = waitlist.findIndex((r) => r.player_id === playerId);
  if (waitIndex !== -1) return { status: "waitlist", position: waitIndex + 1 };
  return { status: "out", position: 0 };
}
