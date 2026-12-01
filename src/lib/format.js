/**
 * Formats an integer amount as FCFA with space thousand separators,
 * e.g. 12500 -> "12 500 FCFA". Non-integer inputs are rounded.
 * @param {number} amount
 * @returns {string}
 */
export function formatFCFA(amount) {
  return `${formatInteger(amount)} FCFA`;
}

/**
 * Formats an integer with space thousand separators, e.g. 1234567 -> "1 234 567".
 * @param {number} value
 * @returns {string}
 */
export function formatInteger(value) {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    throw new TypeError(`Montant invalide : ${value}`);
  }
  const rounded = Math.round(value);
  const sign = rounded < 0 ? '-' : '';
  const digits = String(Math.abs(rounded));
  return sign + digits.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
}
