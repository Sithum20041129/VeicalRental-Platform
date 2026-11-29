import { formatInTimeZone, fromZonedTime } from "date-fns-tz";
import { addHours as dfAddHours } from "date-fns";

export const DEFAULT_TIMEZONE = "Asia/Colombo";

export function formatBusinessDateTime(
  date: Date | string,
  timezone = DEFAULT_TIMEZONE,
  pattern = "MMM d, yyyy 'at' h:mm a"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const tzLabel = timezone === "Asia/Colombo" ? "Colombo time" : timezone;
  return `${formatInTimeZone(d, timezone, pattern)} (${tzLabel})`;
}

export function formatBusinessDate(
  date: Date | string,
  timezone = DEFAULT_TIMEZONE,
  pattern = "MMM d, yyyy"
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return formatInTimeZone(d, timezone, pattern);
}

export function formatInputDateTime(
  date: Date | string,
  timezone = DEFAULT_TIMEZONE
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  return formatInTimeZone(d, timezone, "yyyy-MM-dd'T'HH:mm");
}

export function parseBusinessDateTime(
  localDateTimeStr: string,
  timezone = DEFAULT_TIMEZONE
): Date {
  return fromZonedTime(localDateTimeStr, timezone);
}

export function addHoursUtc(date: Date, hours: number): Date {
  return dfAddHours(date, hours);
}
