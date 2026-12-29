const UNITS = ['KB', 'MB', 'GB', 'TB'];

/** A size as people read it, such as `184 KB`, `3.8 MB` or `22 MB`. */
export function formatSize(bytes: number) {
  if (bytes < 1000) return `${bytes} B`;
  let value = bytes / 1024;
  let unit = 0;
  while (value >= 999.5 && unit < UNITS.length - 1) {
    value /= 1024;
    unit += 1;
  }
  const digits = unit === 0 || value >= 9.95 ? 0 : 1;
  return `${value.toFixed(digits).replace('.0', '')} ${UNITS[unit]}`;
}

/** A day such as `25 December`, with the year when it was not this year. */
export function formatDate(date: string | Date) {
  const day = new Date(date);
  const isThisYear = day.getFullYear() === new Date().getFullYear();
  return day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: isThisYear ? undefined : 'numeric' });
}

/** A day such as `today`, `yesterday` or `25 December`. */
export function formatDay(date: string) {
  const yesterday = new Date();
  yesterday.setDate(yesterday.getDate() - 1);
  const day = formatDate(date);
  if (day === formatDate(new Date())) return 'today';
  return day === formatDate(yesterday) ? 'yesterday' : day;
}

/** Such as `today at 14:02`. */
export function formatMoment(date: string) {
  const time = new Date(date).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return `${formatDay(date)} at ${time}`;
}

const MINUTE_MS = 60_000;

function count(amount: number, thing: string) {
  return `${amount} ${thing}${amount === 1 ? '' : 's'}`;
}

/** How long something still lasts, such as `9 hours` or `6 days`. */
export function formatTimeLeft(ms: number) {
  const minutes = Math.max(1, Math.round(ms / MINUTE_MS));
  if (minutes < 60) return count(minutes, 'minute');
  const hours = Math.round(minutes / 60);
  return hours < 24 ? count(hours, 'hour') : count(Math.round(hours / 24), 'day');
}
