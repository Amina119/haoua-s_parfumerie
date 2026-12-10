import { isValidBusinessDate } from './dates';

/** Fixed list so reports group the same kind of spending together. */
export const EXPENSE_CATEGORIES = [
  'Loyer',
  'Électricité',
  'Eau',
  'Transport',
  'Salaires',
  'Téléphone et internet',
  'Taxes et impôts',
  'Emballages',
  'Autre',
];

/** @param {{date:string,category:string,label:string,amount:number}} e */
export function validExpense(e) {
  return (
    isValidBusinessDate(e.date) &&
    EXPENSE_CATEGORIES.includes(e.category) &&
    typeof e.label === 'string' &&
    e.label.length <= 120 &&
    Number.isSafeInteger(e.amount) &&
    e.amount > 0
  );
}

/**
 * Total and per-category amounts, categories in list order. @param {object[]} expenses
 * @returns {{total:number, categories:{category:string,amount:number}[]}}
 */
export function summarizeExpenses(expenses) {
  const byCategory = new Map();
  let total = 0;
  for (const e of expenses) {
    total += e.amount;
    byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
  }
  if (!Number.isSafeInteger(total)) throw new RangeError('Total trop élevé.');
  return {
    total,
    categories: EXPENSE_CATEGORIES.filter((c) => byCategory.has(c)).map((category) => ({
      category,
      amount: byCategory.get(category),
    })),
  };
}

/** Most recent first, then by category. @param {object[]} expenses */
export const sortExpenses = (expenses) =>
  [...expenses].sort(
    (a, b) => b.date.localeCompare(a.date) || a.category.localeCompare(b.category, 'fr'),
  );
