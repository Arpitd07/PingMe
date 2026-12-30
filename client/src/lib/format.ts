const time = new Intl.DateTimeFormat(undefined, { hour: '2-digit', minute: '2-digit' });
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
const shortDate = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short' });
const longDate = new Intl.DateTimeFormat(undefined, {
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

const DAY_MS = 24 * 60 * 60 * 1000;

const daysAgo = (date: Date) =>
  Math.round((new Date().setHours(0, 0, 0, 0) - new Date(date).setHours(0, 0, 0, 0)) / DAY_MS);

const formatTime = (iso: string) => time.format(new Date(iso));

/** For the chat list: a time today, then a weekday, then a date. */
const formatListTime = (iso: string) => {
  const date = new Date(iso);
  const age = daysAgo(date);
  if (age === 0) return time.format(date);
  if (age === 1) return 'Yesterday';
  return age < 7 ? weekday.format(date) : shortDate.format(date);
};

const formatDay = (iso: string) => {
  const date = new Date(iso);
  const age = daysAgo(date);
  if (age === 0) return 'Today';
  return age === 1 ? 'Yesterday' : longDate.format(date);
};

const isSameDay = (a: string, b: string) =>
  new Date(a).toDateString() === new Date(b).toDateString();

const initialsOf = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map(word => word.charAt(0).toUpperCase())
    .join('');

export { formatDay, formatListTime, formatTime, initialsOf, isSameDay };
