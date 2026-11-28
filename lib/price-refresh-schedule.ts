const DAY_MS = 24 * 60 * 60 * 1000;
const FORTNIGHT_DAYS = 14;

// First maintenance Sunday: 29 November 2026. All dates are in UTC,
// matching Vercel Cron's timezone and keeping the interval exactly 14 days.
const FIRST_REFRESH_DAY_UTC = Date.UTC(2026, 10, 29);

function startOfUtcDay(date: Date): number {
  return Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
}

export function isFortnightlyPriceRefreshDay(now: Date): boolean {
  const daysSinceStart = (startOfUtcDay(now) - FIRST_REFRESH_DAY_UTC) / DAY_MS;
  return daysSinceStart >= 0 && daysSinceStart % FORTNIGHT_DAYS === 0;
}

/** Once a pass has exhausted the catalog, don't start it again that Sunday. */
export function finishedPriceRefreshToday(
  cursor: number,
  lastSuccessAt: string | null,
  now: Date,
): boolean {
  if (cursor !== 0 || !lastSuccessAt) return false;
  const lastSuccessMs = Date.parse(lastSuccessAt);
  const today = startOfUtcDay(now);
  return lastSuccessMs >= today && lastSuccessMs < today + DAY_MS;
}
