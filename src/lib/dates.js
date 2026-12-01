/**
 * Business-date utilities. All business dates are "YYYY-MM-DD" strings in the
 * Africa/Douala timezone, independent of the device's timezone setting.
 */

export const BUSINESS_TIMEZONE = 'Africa/Douala';

const isoDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: BUSINESS_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Returns the business date (Africa/Douala) for the given instant.
 * @param {Date} [now]
 * @returns {string} "YYYY-MM-DD"
 */
export function toBusinessDate(now = new Date()) {
  const parts = Object.fromEntries(
    isoDateFormatter.formatToParts(now).map((p) => [p.type, p.value]),
  );
  return `${parts.year}-${parts.month}-${parts.day}`;
}

/**
 * Validates a "YYYY-MM-DD" string representing a real calendar date.
 * @param {string} value
 * @returns {boolean}
 */
export function isValidBusinessDate(value) {
  if (typeof value !== 'string') return false;
  const m = DATE_RE.exec(value);
  if (!m) return false;
  const [y, mo, d] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const date = new Date(Date.UTC(y, mo - 1, d));
  return date.getUTCFullYear() === y && date.getUTCMonth() === mo - 1 && date.getUTCDate() === d;
}

/**
 * Parses a business date into a UTC-midnight Date (calendar arithmetic only).
 * @param {string} value "YYYY-MM-DD"
 * @returns {Date}
 */
function parseBusinessDate(value) {
  if (!isValidBusinessDate(value)) {
    throw new RangeError(`Date invalide : ${value}`);
  }
  const [y, m, d] = value.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

/**
 * Adds a number of calendar days to a business date.
 * @param {string} value "YYYY-MM-DD"
 * @param {number} days may be negative
 * @returns {string} "YYYY-MM-DD"
 */
export function addDays(value, days) {
  const date = parseBusinessDate(value);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

const longFrFormatter = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'UTC',
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

/**
 * Formats a business date for display, e.g. "lundi 1 décembre 2026".
 * @param {string} value "YYYY-MM-DD"
 * @returns {string}
 */
export function formatBusinessDateLong(value) {
  return longFrFormatter.format(parseBusinessDate(value));
}
