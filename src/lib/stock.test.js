import { expect, it } from 'vitest';
import { adjustmentDelta, stockLevel } from './stock';

it('flags low stock at or below the product threshold, defaulting to 3', () => {
  expect(stockLevel({ stock: null })).toBe('unknown');
  expect(stockLevel({ stock: 0 })).toBe('empty');
  expect(stockLevel({ stock: 3 })).toBe('low');
  expect(stockLevel({ stock: 4 })).toBe('ok');
  expect(stockLevel({ stock: 5, minStock: 5 })).toBe('low');
  expect(stockLevel({ stock: 1, minStock: 0 })).toBe('ok');
});

it('removes units for a loss and sets the counted stock for an inventory', () => {
  expect(adjustmentDelta(5, 'Casse', 2)).toBe(-2);
  expect(adjustmentDelta(5, 'Inventaire', 3)).toBe(-2);
  expect(adjustmentDelta(5, 'Inventaire', 8)).toBe(3);
  expect(adjustmentDelta(5, 'Inventaire', 0)).toBe(-5);
  expect(() => adjustmentDelta(5, 'Casse', 6)).toThrow(/plus que le stock/);
  expect(() => adjustmentDelta(5, 'Perte ou vol', 0)).toThrow(/au moins 1/);
  expect(() => adjustmentDelta(5, 'Inventaire', 5)).toThrow(/identique/);
  expect(() => adjustmentDelta(5, 'Casse', 1.5)).toThrow(/entier/);
  expect(() => adjustmentDelta(5, 'Vente', 1)).toThrow(/motif/);
  expect(() => adjustmentDelta(null, 'Casse', 1)).toThrow(/stock actuel/);
});
