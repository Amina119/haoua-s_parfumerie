/** @param {{costPrice:number,sellingPrice:number,bundleSize:number|null,bundlePrice:number|null}} p */
export function validPrices(p) {
  const whole = (n) => Number.isSafeInteger(n) && n >= 0;
  return (
    whole(p.costPrice) &&
    whole(p.sellingPrice) &&
    ((p.bundleSize === null && p.bundlePrice === null) ||
      (whole(p.bundleSize) && p.bundleSize >= 2 && whole(p.bundlePrice) && p.bundlePrice > 0))
  );
}

/** Calculate from the sale snapshot, never the current product. @param {object} sale */
export function saleTotals(sale) {
  const { singles, packs, costPrice, sellingPrice, bundleSize, bundlePrice } = sale;
  if (
    !validPrices(sale) ||
    ![singles, packs].every((n) => Number.isSafeInteger(n) && n >= 0) ||
    (packs && !bundleSize)
  )
    throw new RangeError('Prix ou quantités invalides.');
  const amount = singles * sellingPrice + packs * (bundlePrice ?? 0);
  const items = singles + packs * (bundleSize ?? 0);
  const cost = items * costPrice;
  if (![amount, items, cost].every(Number.isSafeInteger)) throw new RangeError('Total trop élevé.');
  return { amount, items, profit: amount - cost };
}

/** Aggregate recorded rows by stable product ID and business date. @param {object[]} sales */
export function summarize(sales) {
  const totals = { amount: 0, items: 0, profit: 0 };
  const products = new Map(),
    days = new Map();
  for (const sale of sales) {
    if (!sale.singles && !sale.packs) continue;
    const values = saleTotals(sale);
    for (const key of Object.keys(totals)) totals[key] += values[key];
    const product = products.get(sale.productId) ?? {
      id: sale.productId,
      name: sale.productName,
      singles: 0,
      packs: 0,
      amount: 0,
      profit: 0,
    };
    product.singles += sale.singles;
    product.packs += sale.packs;
    product.amount += values.amount;
    product.profit += values.profit;
    products.set(product.id, product);
    days.set(sale.date, (days.get(sale.date) ?? 0) + values.amount);
  }
  return {
    totals,
    products: [...products.values()].sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    days: [...days]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([date, amount]) => ({ date, amount })),
  };
}
