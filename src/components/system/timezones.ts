export const AUTO_DARK_TIME_OPTIONS: Array<{ value: string; label: string }> = [
  { value: '18:00', label: '6:00PM' },
  { value: '19:00', label: '7:00PM' },
  { value: '20:00', label: '8:00PM' },
  { value: '21:00', label: '9:00PM' },
  { value: '22:00', label: '10:00PM' },
  { value: '23:00', label: '11:00PM' },
];

export function formatRouterTime(date: Date, timeZone: string, locale = 'en'): string {
  try {
    if (locale.startsWith('zh')) {
      return new Intl.DateTimeFormat('zh-CN', {
        timeZone: timeZone || 'UTC',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit',
        weekday: 'short',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
        hour12: false,
        timeZoneName: 'short',
      }).format(date);
    }
    const formatted = new Intl.DateTimeFormat('en-GB', {
      timeZone: timeZone || 'UTC',
      weekday: 'long',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
      timeZoneName: 'short',
    }).format(date);
    return formatted.replace(/, /g, ' ').replace(/^(\w+)\s/, '$1, ');
  } catch {
    return date.toUTCString();
  }
}
