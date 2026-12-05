// Event dates are plain "YYYY-MM-DD" strings. "Today" is always India time, so
// the server and every visitor's browser agree on which events are still ahead.

export function todayISO() {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());
}

function atNoon(dateISO) {
  return new Date(`${dateISO}T12:00:00Z`);
}

export function addDays(dateISO, days) {
  const date = atNoon(dateISO);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

export function dateParts(dateISO) {
  const date = atNoon(dateISO);
  const part = (options) => new Intl.DateTimeFormat("en-US", { timeZone: "UTC", ...options }).format(date);
  return { month: part({ month: "short" }).toUpperCase(), day: part({ day: "2-digit" }) };
}

export function shortDate(dateISO) {
  const { month, day } = dateParts(dateISO);
  return `${month} ${day}`;
}

export function longDate(dateISO) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "UTC",
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(atNoon(dateISO));
}

// Saturday and Sunday of the current week; on a Sunday that is just today.
export function weekendRange(today) {
  const weekday = atNoon(today).getUTCDay();
  if (weekday === 0) return [today, today];
  const saturday = addDays(today, 6 - weekday);
  return [saturday, addDays(saturday, 1)];
}
