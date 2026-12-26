const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function isValidIsoDate(dateStr: string): boolean {
  if (!ISO_DATE_RE.test(dateStr)) return false;
  const [y, m, d] = dateStr.split("-").map(Number);
  if (!y || !m || !d) return false;
  const dt = new Date(Date.UTC(y, m - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === m - 1 && dt.getUTCDate() === d;
}

export function formatUtcDate(date: Date): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, "0");
  const d = String(date.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

const shortDateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  timeZone: "UTC",
});

export function formatShortDate(date: string): string {
  return shortDateFormatter.format(new Date(`${date}T00:00:00Z`));
}

export function addDaysToIsoDate(dateStr: string, deltaDays: number): string {
  const [y, m, d] = dateStr.split("-").map(Number);
  const dt = new Date(Date.UTC(y!, m! - 1, d! + deltaDays));
  return formatUtcDate(dt);
}

/**
 * Ensures a client-supplied YYYY-MM-DD date is not more than 1 day in the future
 * relative to UTC today (accommodates UTC+14 timezones while blocking bogus future dates)
 * and not older than the retention window.
 */
export function isWithinSyncDateWindow(
  dateStr: string,
  nowMs: number,
  retentionDays: number,
): boolean {
  if (!isValidIsoDate(dateStr)) return false;
  const todayUtc = formatUtcDate(new Date(nowMs));
  const maxAllowed = addDaysToIsoDate(todayUtc, 1);
  const minAllowed = addDaysToIsoDate(todayUtc, -(retentionDays + 1));
  return dateStr >= minAllowed && dateStr <= maxAllowed;
}

export function getRetentionCutoffDate(nowMs: number, retentionDays: number): string {
  const todayUtc = formatUtcDate(new Date(nowMs));
  return addDaysToIsoDate(todayUtc, -retentionDays);
}

/**
 * Returns `count` consecutive YYYY-MM-DD strings ending at `endDate` (oldest first).
 */
export function buildDateRangeEndingAt(endDate: string, count: number): string[] {
  const dates: string[] = [];
  for (let i = count - 1; i >= 0; i--) {
    dates.push(addDaysToIsoDate(endDate, -i));
  }
  return dates;
}

export function formatDurationMinutes(totalMinutes: number | null | undefined): string {
  if (totalMinutes == null || !Number.isFinite(totalMinutes) || totalMinutes < 0) {
    return "-";
  }
  const rounded = Math.round(totalMinutes);
  const hours = Math.floor(rounded / 60);
  const mins = rounded % 60;
  if (hours === 0) return `${mins}m`;
  if (mins === 0) return `${hours}h`;
  return `${hours}h ${mins}m`;
}

/** Formats a pairing lifetime without rounding away partial minutes. */
export function formatPairingLifetime(totalSeconds: number): string {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  const parts: string[] = [];
  if (minutes > 0) parts.push(`${minutes} ${minutes === 1 ? "minute" : "minutes"}`);
  if (seconds > 0 || parts.length === 0) {
    parts.push(`${seconds} ${seconds === 1 ? "second" : "seconds"}`);
  }
  return parts.join(" ");
}
