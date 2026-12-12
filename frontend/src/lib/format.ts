const rupeeFormatter = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' });

const dateFormatter = new Intl.DateTimeFormat('en-IN', {
  weekday: 'short',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
});

const timeFormatter = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

/** 50000 paise -> "₹500.00". */
export function formatPrice(paise: number): string {
  return paise === 0 ? 'Free' : rupeeFormatter.format(paise / 100);
}

/** "499.50" typed by the user -> 49950 paise. Returns null when the text is not a valid amount. */
export function rupeesToPaise(text: string): number | null {
  if (text.trim() === '') return null;
  const rupees = Number(text);
  if (!Number.isFinite(rupees) || rupees < 0) return null;
  return Math.round(rupees * 100);
}

/** 49950 paise -> "499.50" (and 50000 -> "500") for showing in a price field. */
export function paiseToRupees(paise: number): string {
  return paise % 100 === 0 ? String(paise / 100) : (paise / 100).toFixed(2);
}

/** ISO date-time -> "Fri, 15 Jan 2027, 6:30 pm" in the visitor's own time zone. */
export function formatDateTime(iso: string): string {
  const date = new Date(iso);
  // Pick the parts by name so the result reads the same in every browser.
  const part = (type: Intl.DateTimeFormatPartTypes) =>
    dateFormatter.formatToParts(date).find((candidate) => candidate.type === type)?.value ?? '';
  return `${part('weekday')}, ${part('day')} ${part('month')} ${part('year')}, ${timeFormatter.format(date)}`;
}

/** ISO date-time -> "2027-01-15T18:30", the format a datetime-local input needs (local time). */
export function toDateTimeLocalValue(iso: string): string {
  const date = new Date(iso);
  const pad = (value: number) => String(value).padStart(2, '0');
  return (
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
    `T${pad(date.getHours())}:${pad(date.getMinutes())}`
  );
}
