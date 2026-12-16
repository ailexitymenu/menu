const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 2 });
const paise = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
/** ₹150 stays whole, ₹149.50 shows both decimals. */
export const rupees = (value: number) => `₹${(Number.isInteger(value) ? inr : paise).format(value)}`;
export const count = (value: number) => inr.format(value);

export const formatDate = (iso: string) =>
  new Intl.DateTimeFormat('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(iso.slice(0, 10)));

/** wa.me link. Ten-digit numbers are treated as Indian. */
export function waLink(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, '');
  const number = digits.length === 10 ? `91${digits}` : digits;
  return `https://wa.me/${number}${message ? `?text=${encodeURIComponent(message)}` : ''}`;
}

export const telLink = (phone: string) => `tel:${phone.replace(/[^\d+]/g, '')}`;

export const slugify = (name: string) =>
  name
    .normalize('NFKD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/['’]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 60)
    .replace(/^-+|-+$/g, '');

const IST_OFFSET = 5.5 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

/** Calendar date in India as YYYY-MM-DD. */
export const todayIST = () => new Date(Date.now() + IST_OFFSET).toISOString().slice(0, 10);

/** Midnight IST, `daysAgo` days back, as a UTC timestamp. */
export const startOfDayIST = (daysAgo = 0) =>
  new Date(Date.parse(todayIST()) - IST_OFFSET - daysAgo * DAY).toISOString();

export const daysUntil = (date: string) =>
  Math.round((Date.parse(date.slice(0, 10)) - Date.parse(todayIST())) / DAY);

export function addYears(date: string, years: number): string {
  const d = new Date(date);
  d.setUTCFullYear(d.getUTCFullYear() + years);
  return d.toISOString().slice(0, 10);
}
