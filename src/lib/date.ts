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

const shortDateWithYearFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

/** Formats an ISO timestamp as a human-friendly relative time ("just now", "2 min ago", "3 hr 23 min ago"). */
export function formatRelativeTime(iso: string, nowMs: number): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const diffSec = Math.floor((nowMs - dt.getTime()) / 1000);
  if (diffSec < 60) return "just now";
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin} min ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    const remMin = diffMin % 60;
    return remMin === 0 ? `${diffHr} hr ago` : `${diffHr} hr ${remMin} min ago`;
  }
  const diffDays = Math.floor(diffHr / 24);
  if (diffDays === 1) return "yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  const sameYear = dt.getUTCFullYear() === new Date(nowMs).getUTCFullYear();
  return sameYear ? shortDateFormatter.format(dt) : shortDateWithYearFormatter.format(dt);
}

/** Formats an ISO timestamp for a tooltip in the given IANA timezone (falling back to UTC). */
export function formatLocalTimestamp(iso: string, timeZone: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return iso;
  const opts: Intl.DateTimeFormatOptions = {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZoneName: "short",
  };
  try {
    return new Intl.DateTimeFormat("en-US", { ...opts, timeZone }).format(dt);
  } catch {
    return new Intl.DateTimeFormat("en-US", { ...opts, timeZone: "UTC" }).format(dt);
  }
}
