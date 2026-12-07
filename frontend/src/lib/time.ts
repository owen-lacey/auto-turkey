const pad = (n: number) => String(n).padStart(2, '0');

export function formatTime(date: Date): string {
  return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function formatDateTime(date: Date): string {
  return date.toLocaleString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** Value for an `<input type="datetime-local">`, in the device's time zone. */
export function toLocalInputValue(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export const minutesBetween = (from: Date, to: Date): number => Math.round((to.getTime() - from.getTime()) / 60_000);

/** Today's date at an `HH:mm` value from an `<input type="time">`. */
export function todayAt(hhmm: string, now: Date): Date {
  const [hours, minutes] = hhmm.split(':').map(Number);
  const date = new Date(now);
  date.setHours(hours, minutes, 0, 0);
  return date;
}

export const minutesAgo = (minutes: number): Date => new Date(Date.now() - minutes * 60_000);

export const isFuture = (date: Date): boolean => date.getTime() > Date.now();

/** "45m", "2h", "3h 20m". */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}
