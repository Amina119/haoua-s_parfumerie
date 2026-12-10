/** Alert level used when a product has no minimum of its own (older or imported products). */
export const DEFAULT_MIN_STOCK = 3;

/** Reasons for a stock correction. « Inventaire » may add or remove units; the others only remove. */
export const ADJUSTMENT_REASONS = ['Casse', 'Perte ou vol', 'Don ou usage personnel', 'Inventaire'];
export const COUNT_REASON = 'Inventaire';

/** @param {{stock?:number|null,minStock?:number|null}} p @returns {'unknown'|'empty'|'low'|'ok'} */
export function stockLevel(p) {
  if (p.stock == null) return 'unknown';
  if (p.stock === 0) return 'empty';
  return p.stock <= (p.minStock ?? DEFAULT_MIN_STOCK) ? 'low' : 'ok';
}

/**
 * Units to add (positive) or remove (negative) for a correction.
 * @param {number} stock current stock @param {string} reason @param {number} quantity
 * units removed, or for « Inventaire » the counted stock
 */
export function adjustmentDelta(stock, reason, quantity) {
  if (!Number.isSafeInteger(stock) || stock < 0)
    throw new Error('Renseignez d’abord le stock actuel du produit.');
  if (!ADJUSTMENT_REASONS.includes(reason)) throw new Error('Choisissez un motif.');
  if (!Number.isSafeInteger(quantity) || quantity < 0)
    throw new Error('Saisissez un nombre entier d’unités.');
  if (reason === COUNT_REASON) {
    if (quantity === stock) throw new Error('Le stock compté est identique au stock actuel.');
    return quantity - stock;
  }
  if (quantity === 0) throw new Error('Saisissez au moins 1 unité à retirer.');
  if (quantity > stock) throw new Error(`Impossible de retirer plus que le stock (${stock}).`);
  return -quantity;
}
