const TIME_FORMAT = new Intl.DateTimeFormat('en', { hour: '2-digit', minute: '2-digit' });
const DATE_FORMAT = new Intl.DateTimeFormat('en', { month: 'short', day: 'numeric' });

export function chatTime(value: string) {
  const date = new Date(value);
  const sameDay = date.toDateString() === new Date().toDateString();

  return sameDay ? TIME_FORMAT.format(date) : DATE_FORMAT.format(date);
}
