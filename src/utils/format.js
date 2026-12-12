// Formatting helpers: Indian number grouping, lakh/crore, India time.

const rupees = new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 });

export const formatPrice = (amount) => (amount == null ? '—' : rupees.format(amount));

const compact = (n) => String(Number(n.toFixed(2)));
export function formatPriceShort(amount) {
  if (amount == null) return '—';
  if (amount >= 10_000_000) return `₹${compact(amount / 10_000_000)} Cr`;
  if (amount >= 100_000) return `₹${compact(amount / 100_000)} Lakh`;
  return formatPrice(amount);
}

export const formatArea = (sqft) => (sqft == null ? '' : `${sqft.toLocaleString('en-IN')} sq ft`);

const IST = { timeZone: 'Asia/Kolkata' };
export function formatDate(iso) {
  return iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', ...IST }) : '';
}
export function formatDateTime(iso) {
  return iso
    ? new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', ...IST })
    : '';
}

// How long something has been waiting: "45 min", "5 h", "2 days 3 h".
// The moderation queue shows this so the oldest work is obvious (BRD NFR:
// review within one working day).
export function waitingTime(iso, now = Date.now()) {
  if (!iso) return '';
  const minutes = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h`;
  const days = Math.floor(hours / 24);
  const rest = hours % 24;
  return `${days} day${days === 1 ? '' : 's'}${rest ? ` ${rest} h` : ''}`;
}

// Waiting longer than a working day is overdue.
export const isOverdue = (iso, now = Date.now()) => Boolean(iso) && now - new Date(iso).getTime() > 24 * 3600_000;
