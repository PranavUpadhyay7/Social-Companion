// "Door-verified" and how often someone goes out, from door check-ins with a
// SceneMates pass. Only a band is ever shown: never a count, a party or a date.
// Pure, so the rules can be tested without a database.

export const MIN_CHECK_INS = 3;
export const RECENT_DAYS = 90;
export const WEEKENDS_FROM = 8;

// What each band means, for the info panel next to the badge.
export const BANDS = [
  { level: "verified", title: "Door-verified", text: `Checked in at the door of at least ${MIN_CHECK_INS} parties with a SceneMates pass.` },
  { level: "few", title: "Out every few weeks", text: `${MIN_CHECK_INS} to ${WEEKENDS_FROM - 1} check-ins in the last ${RECENT_DAYS} days.` },
  { level: "weekends", title: "Out most weekends", text: `${WEEKENDS_FROM} or more check-ins in the last ${RECENT_DAYS} days.` },
];

/**
 * total: parties checked in at, ever. recent: in the last RECENT_DAYS days.
 * Returns null below MIN_CHECK_INS, so nobody is shown a low number.
 */
export function nightsOutBand({ total = 0, recent = 0 } = {}) {
  if (!(total >= MIN_CHECK_INS)) return null;
  if (recent >= WEEKENDS_FROM) return { level: "weekends", label: "Out most weekends" };
  if (recent >= MIN_CHECK_INS) return { level: "few", label: "Out every few weeks" };
  return { level: "verified", label: "" };
}
