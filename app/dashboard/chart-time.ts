/** Report buckets use UTC, independently of the viewer's local timezone. */
export function formatChartTime(value: unknown): string {
  const raw = String(value ?? '');
  const hourly = raw.includes('T');
  const date = new Date(hourly ? raw : `${raw}T00:00:00Z`);
  if (!Number.isFinite(date.getTime())) return raw;
  const day = date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'UTC' });
  return hourly ? `${day}, ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: 'UTC' })} UTC` : `${day} UTC`;
}
