import { useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCategories, useProducts, useDailySales } from '../hooks/useShop';
import { changeSale } from '../services/shop';
import { isValidBusinessDate, toBusinessDate } from '../lib/dates';
import { saleTotals, summarize } from '../lib/pricing';
import { formatFCFA } from '../lib/format';
import { formatBusinessDateLong } from '../lib/dates';
import { stockLevel } from '../lib/stock';
import {
  Page,
  DataState,
  NoRows,
  Counter,
  Totals,
  Monogram,
  ProductThumb,
} from '../components/ShopUI';

export default function SalesPage() {
  const [date, setDate] = useState(toBusinessDate),
    [search, setSearch] = useState('');
  const cats = useCategories(),
    inventory = useProducts(),
    sales = useDailySales(date);
  const {
      user: { uid },
    } = useAuth(),
    { runWrite } = useOutletContext();
  const byProduct = new Map(sales.rows.map((s) => [s.productId, s]));
  const groups = new Map();
  for (const product of inventory.rows) {
    const sale = byProduct.get(product.id);
    if (product.archived && !sale) continue;
    const name = sale?.productName ?? product.name;
    if (!name.toLocaleLowerCase('fr').includes(search.trim().toLocaleLowerCase('fr'))) continue;
    const category = sale?.categoryName ?? cats.rows.find((c) => c.id === product.categoryId)?.name;
    if (!category) continue;
    const group = groups.get(category) ?? [];
    group.push({ product, sale, name });
    groups.set(category, group);
  }
  return (
    <Page
      title="Ventes du jour"
      subtitle={isValidBusinessDate(date) ? formatBusinessDateLong(date) : null}
    >
      <div className="filters">
        <label>
          Date des ventes
          <input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
        </label>
        <label>
          Rechercher un produit
          <input type="search" value={search} onChange={(e) => setSearch(e.target.value)} />
        </label>
      </div>
      {!isValidBusinessDate(date) ? (
        <p role="alert" className="notice error">
          Choisissez une date valide.
        </p>
      ) : (
        <DataState sources={[cats, inventory, sales]}>
          {!groups.size && (
            <NoRows title={search ? 'Aucun produit correspondant' : 'Aucun produit à vendre'}>
              {search ? 'Essayez un autre nom.' : 'Ajoutez un produit dans le catalogue.'}
            </NoRows>
          )}
          {[...groups]
            .sort(([a], [b]) => a.localeCompare(b, 'fr'))
            .map(([category, rows]) => (
              <article key={category} className="panel catalog-section">
                <div className="category-heading">
                  <Monogram name={category} />
                  <h2>{category}</h2>
                  <span className="category-count">
                    {rows.length} {rows.length > 1 ? 'produits' : 'produit'}
                  </span>
                </div>
                {rows
                  .sort((a, b) => a.name.localeCompare(b.name, 'fr'))
                  .map(({ product, sale, name }) => {
                    const prices = sale ?? product;
                    const adjust = (field, delta) =>
                      runWrite(() => changeSale(uid, date, product, category, sale, field, delta));
                    return (
                      <div key={product.id} className="sale-row" data-sold={!!sale}>
                        <div className="sale-product">
                          <ProductThumb product={{ ...product, name }} />
                          <div>
                            <h3>
                              {name}
                              {product.archived ? ' (archivé)' : ''}
                            </h3>
                            <div className="sale-meta">
                              <span className="price-chip">
                                {formatFCFA(prices.sellingPrice)} / unité
                              </span>
                              <span
                                className="stock-tag"
                                data-empty={product.stock === 0}
                                data-low={stockLevel(product) === 'low'}
                                data-unknown={product.stock == null}
                              >
                                {product.stock == null
                                  ? 'Stock à renseigner dans Produits'
                                  : `${stockLevel(product) === 'low' ? 'Stock faible' : 'Stock disponible'} : ${product.stock} unité(s)`}
                              </span>
                            </div>
                          </div>
                        </div>
                        <Counter
                          label="Unités"
                          value={sale?.singles ?? 0}
                          disabled={product.stock == null}
                          cannotAdd={product.stock < 1 || product.archived}
                          onChange={(d) => adjust('singles', d)}
                        />
                        {prices.bundleSize && (
                          <Counter
                            label={`Lots (${prices.bundleSize} pour ${formatFCFA(prices.bundlePrice)})`}
                            value={sale?.packs ?? 0}
                            disabled={product.stock == null}
                            cannotAdd={product.stock < prices.bundleSize || product.archived}
                            onChange={(d) => adjust('packs', d)}
                          />
                        )}
                        <strong className="subtotal">
                          Sous-total : {formatFCFA(sale ? saleTotals(sale).amount : 0)}
                        </strong>
                      </div>
                    );
                  })}
              </article>
            ))}
          <Totals daily totals={summarize(sales.rows).totals} />
        </DataState>
      )}
    </Page>
  );
}
