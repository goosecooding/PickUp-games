// Shared shapes of the database tables, written as JSDoc so VS Code gives
// autocomplete in plain JS. Use them like:  /** @type {import('@/lib/types').Match} */
// This file has no runtime code.

/** @typedef {'football' | 'basketball'} Sport */
/** @typedef {'upcoming' | 'played' | 'cancelled'} MatchStatus */
/** @typedef {'A' | 'B'} Team */

/**
 * @typedef {Object} Player
 * @property {string} id          uuid
 * @property {string} name        unique
 * @property {string} created_at  ISO timestamp
 */

/**
 * @typedef {Object} Match
 * @property {string} id
 * @property {Sport} sport
 * @property {string | null} location
 * @property {string} starts_at    ISO timestamp
 * @property {number} max_players
 * @property {MatchStatus} status
 * @property {number | null} score_a
 * @property {number | null} score_b
 * @property {string} created_at
 */

/**
 * @typedef {Object} Registration
 * @property {string} match_id
 * @property {string} player_id
 * @property {Team | null} team    null until the admin splits teams
 * @property {string} created_at   order of sign-up → decides "in" vs waitlist
 */

/**
 * @typedef {Object} MatchStat
 * @property {string} match_id
 * @property {string} player_id
 * @property {number} goals        for basketball this means POINTS
 * @property {number} assists
 */

export {};
