// "What's new" requests look slightly further back than the last check, so a
// message saved while that check was running is not lost. Clients drop repeats.
const OVERLAP_MS = 5_000;

export function sinceCursor(value) {
  const time = value ? Date.parse(value) : Number.NaN;
  return Number.isNaN(time) ? null : new Date(time - OVERLAP_MS);
}
