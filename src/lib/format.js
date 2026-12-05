// Small display helpers shared by server and client components.

/** @typedef {import('@/lib/types').Sport} Sport */

export const SPORTS = {
  football: { icon: "⚽", label: "Football", statLabel: "Goals" },
  basketball: { icon: "🏀", label: "Basketball", statLabel: "Points" },
};

// Always format in Algeria's timezone: the server runs in UTC, so without this
// a 20:00 match would be shown as 19:00.
const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Algiers",
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "2-digit",
  minute: "2-digit",
});

/** @param {string} iso */
export function formatMatchDate(iso) {
  return dateFormatter.format(new Date(iso));
}

const dayFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Algiers",
  weekday: "short",
  day: "numeric",
  month: "short",
});
const timeFormatter = new Intl.DateTimeFormat("en-GB", {
  timeZone: "Africa/Algiers",
  hour: "2-digit",
  minute: "2-digit",
});

/** "Sun 6 Dec" @param {string} iso */
export function formatMatchDay(iso) {
  return dayFormatter.format(new Date(iso));
}

/** "20:00" @param {string} iso */
export function formatMatchTime(iso) {
  return timeFormatter.format(new Date(iso));
}
