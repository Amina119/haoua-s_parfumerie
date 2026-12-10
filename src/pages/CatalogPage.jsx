import { memo, useCallback, useMemo, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCategories, useProducts } from '../hooks/useShop';
import { saveCategory, removeCategory, saveProduct, adjustStock } from '../services/shop';
import {
  ADJUSTMENT_REASONS,
  COUNT_REASON,
  DEFAULT_MIN_STOCK,
  adjustmentDelta,
  stockLevel,
} from '../lib/stock';
import { validPrices } from '../lib/pricing';
import { makeProductPhoto } from '../lib/productPhoto';
import { formatFCFA } from '../lib/format';
import { exportCatalog } from '../lib/workbook';
import { toBusinessDate } from '../lib/dates';
import { Page, DataState, NoRows, Monogram, ProductThumb, Profit } from '../components/ShopUI';
import Modal from '../components/Modal';
import ProductImport from '../components/ProductImport';
import Button from '../components/Button';

function ProductForm({ product, categories, onSave }) {
  const [form, setForm] = useState(() => ({
    name: product?.name ?? '',
    categoryId: product?.categoryId ?? categories[0]?.id ?? '',
    costPrice: product?.costPrice ?? '',
    sellingPrice: product?.sellingPrice ?? '',
    bundleSize: product?.bundleSize ?? '',
    bundlePrice: product?.bundlePrice ?? '',
    stock: product?.stock == null ? '' : 0,
    minStock: product?.minStock ?? DEFAULT_MIN_STOCK,
  }));
  const [error, setError] = useState('');
  const [photo, setPhoto] = useState(product?.photo ?? null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoError, setPhotoError] = useState('');
  async function selectPhoto(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = '';
    setPhotoBusy(true);
    setPhotoError('');
    try {
      setPhoto(await makeProductPhoto(file));
    } catch (err) {
      setPhotoError(err.message);
    } finally {
      setPhotoBusy(false);
    }
  }
  const field = (key) => ({
    name: key,
    value: form[key],
    onChange: (e) => {
      setError('');
      setForm({ ...form, [key]: e.target.value });
    },
  });
  const price = (key) => (form[key] === '' ? null : Number(form[key]));
  const prices = {
    costPrice: price('costPrice'),
    sellingPrice: price('sellingPrice'),
    bundleSize: price('bundleSize'),
    bundlePrice: price('bundlePrice'),
  };
  const valid = validPrices(prices);
  return (
    <form
      className="shop-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (photoBusy || photoError) return;
        const element = e.currentTarget;
        const invalid = (key, message) => {
          setError(message);
          element.elements.namedItem(key)?.focus();
        };
        if (!form.name.trim()) return invalid('name', 'Saisissez le nom du produit.');
        if (!categories.some((c) => c.id === form.categoryId))
          return invalid('categoryId', 'Choisissez une catégorie.');
        const stock = price('stock');
        if (!Number.isSafeInteger(stock) || stock < 0) {
          invalid('stock', 'Saisissez le stock en unités entières (0 si le produit est épuisé).');
          return;
        }
        const minStock = price('minStock');
        if (!Number.isSafeInteger(minStock) || minStock < 0)
          return invalid(
            'minStock',
            'Saisissez le seuil d’alerte en unités entières (0 pour désactiver).',
          );
        for (const [key, label] of [
          ['costPrice', 'prix d’achat'],
          ['sellingPrice', 'prix de vente'],
        ]) {
          if (!Number.isSafeInteger(prices[key]) || prices[key] < 0)
            return invalid(key, `Saisissez le ${label} en FCFA entiers (0 ou plus).`);
        }
        for (const key of ['bundleSize', 'bundlePrice']) {
          if (element.elements.namedItem(key).validity.badInput)
            return invalid(key, 'Saisissez un nombre entier pour le lot.');
        }
        if (!valid) {
          const key =
            Number.isSafeInteger(prices.bundleSize) && prices.bundleSize >= 2
              ? 'bundlePrice'
              : 'bundleSize';
          return invalid(
            key,
            'Pour vendre en lot, indiquez au moins 2 unités et un prix entier supérieur à 0. Sinon, laissez les deux champs du lot vides.',
          );
        }
        const change = photo !== (product?.photo ?? null) ? { photo } : {};
        onSave({
          name: form.name.trim(),
          categoryId: form.categoryId,
          ...prices,
          stock,
          minStock,
          ...change,
        });
      }}
    >
      <label>
        Nom du produit
        <input required maxLength={120} {...field('name')} />
      </label>
      <label>
        Catégorie
        <select required {...field('categoryId')}>
          {categories.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </label>
      <div className="field-grid">
        <label>
          {product?.stock == null
            ? 'Stock actuel (unités)'
            : `Réapprovisionnement (unités à ajouter au stock de ${product.stock})`}
          <input required type="number" step="1" min="0" {...field('stock')} />
        </label>
        <label>
          Alerte « stock faible » à partir de (unités)
          <input required type="number" step="1" min="0" {...field('minStock')} />
        </label>
        {[
          ['costPrice', 'Prix d’achat (FCFA)', 0],
          ['sellingPrice', 'Prix de vente (FCFA)', 0],
          ['bundleSize', 'Unités par lot (facultatif)', 2],
          ['bundlePrice', 'Prix du lot (FCFA, facultatif)', 1],
        ].map(([key, label, min]) => (
          <label key={key}>
            {label}
            <input
              type="number"
              step="1"
              min={min}
              required={key === 'costPrice' || key === 'sellingPrice'}
              {...field(key)}
            />
          </label>
        ))}
      </div>
      <label>
        Photo du produit (facultatif)
        <input
          type="file"
          accept="image/jpeg,image/png,image/webp"
          disabled={photoBusy}
          onChange={selectPhoto}
        />
      </label>
      <small>JPG, PNG ou WebP · 10 Mo maximum. Seule la photo réduite est conservée.</small>
      {photoBusy && <p role="status">Préparation de la photo…</p>}
      {photoError && (
        <div role="alert" className="notice error">
          {photoError}{' '}
          <Button variant="ghost" onClick={() => setPhotoError('')}>
            Ignorer ce fichier
          </Button>
        </div>
      )}
      {photo && (
        <div className="actions">
          <img className="product-photo preview" src={photo} alt="Aperçu de la photo du produit" />
          <Button
            variant="secondary"
            disabled={photoBusy}
            onClick={() => {
              setPhoto(null);
              setPhotoError('');
            }}
          >
            Retirer la photo
          </Button>
        </div>
      )}
      {valid && (
        <div className="notice">
          Bénéfice/unité : {formatFCFA(prices.sellingPrice - prices.costPrice)}
          {prices.bundleSize && (
            <>
              {' '}
              · Bénéfice/lot :{' '}
              {formatFCFA(prices.bundlePrice - prices.bundleSize * prices.costPrice)}
            </>
          )}
          {prices.sellingPrice < prices.costPrice ||
          (prices.bundleSize && prices.bundlePrice < prices.bundleSize * prices.costPrice) ? (
            <p>Attention : vente à perte.</p>
          ) : null}
        </div>
      )}
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      <Button type="submit" disabled={photoBusy || !!photoError}>
        Enregistrer
      </Button>
    </form>
  );
}

function CategoryForm({ category, onSave }) {
  const [name, setName] = useState(category?.name ?? '');
  return (
    <form
      className="shop-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (name.trim()) onSave(name.trim());
      }}
    >
      <label>
        Nom de la catégorie
        <input required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
      </label>
      <Button type="submit" disabled={!name.trim()}>
        Enregistrer
      </Button>
    </form>
  );
}

function StockAdjustForm({ product, onSave }) {
  const [reason, setReason] = useState(ADJUSTMENT_REASONS[0]),
    [quantity, setQuantity] = useState(''),
    [note, setNote] = useState(''),
    [error, setError] = useState('');
  const counting = reason === COUNT_REASON;
  return (
    <form
      className="shop-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        try {
          const delta = adjustmentDelta(
            product.stock,
            reason,
            quantity === '' ? NaN : Number(quantity),
          );
          onSave({ date: toBusinessDate(), delta, reason, note: note.trim() });
        } catch (err) {
          setError(err.message);
          e.currentTarget.elements.namedItem('quantity')?.focus();
        }
      }}
    >
      <p>
        Stock actuel : <strong>{product.stock} unité(s)</strong>. Les ventes et le chiffre
        d’affaires ne sont pas modifiés.
      </p>
      <label>
        Motif
        <select
          value={reason}
          onChange={(e) => {
            setError('');
            setReason(e.target.value);
          }}
        >
          {ADJUSTMENT_REASONS.map((r) => (
            <option key={r} value={r}>
              {r === COUNT_REASON ? 'Inventaire (stock compté)' : r}
            </option>
          ))}
        </select>
      </label>
      <label>
        {counting ? 'Stock réellement compté (unités)' : 'Unités à retirer'}
        <input
          name="quantity"
          required
          type="number"
          step="1"
          min={counting ? 0 : 1}
          max={counting ? undefined : product.stock}
          value={quantity}
          onChange={(e) => {
            setError('');
            setQuantity(e.target.value);
          }}
        />
      </label>
      <label>
        Remarque (facultatif)
        <input maxLength={120} value={note} onChange={(e) => setNote(e.target.value)} />
      </label>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      <Button type="submit">Corriger le stock</Button>
    </form>
  );
}

function StockTag({ p }) {
  const level = stockLevel(p);
  return (
    <span className="stock-tag" data-empty={level === 'empty'} data-low={level === 'low'}>
      {p.stock ?? 'À renseigner'}
      {level === 'low' && ' · Stock faible'}
    </span>
  );
}

function CatalogActions({ row, products, setDialog }) {
  return (
    <div className="actions">
      <Button variant="secondary" onClick={() => setDialog({ item: row })}>
        {products ? 'Modifier' : 'Renommer'}
      </Button>
      {products && row.stock != null && (
        <Button variant="secondary" onClick={() => setDialog({ item: row, adjust: true })}>
          Corriger le stock
        </Button>
      )}
      <Button variant="ghost" onClick={() => setDialog({ item: row, remove: true })}>
        {products ? 'Archiver' : 'Supprimer'}
      </Button>
    </div>
  );
}

function CatalogSummary({ categories, grouped }) {
  let count = 0,
    units = 0,
    empty = 0,
    low = 0,
    value = 0;
  for (const rows of grouped.values())
    for (const p of rows) {
      count++;
      units += p.stock ?? 0;
      if (p.stock === 0) empty++;
      if (stockLevel(p) === 'low') low++;
      value += (p.stock ?? 0) * (p.costPrice ?? 0);
    }
  const stats = [
    ['Catégories', categories.length],
    ['Produits actifs', count],
    ['Unités en stock', units.toLocaleString('fr-FR')],
    ['Stock faible', low],
    ['Produits épuisés', empty],
    ['Valeur du stock (achat)', formatFCFA(value)],
  ];
  return (
    <dl className="catalog-summary" aria-label="Résumé du catalogue">
      {stats.map(([label, v]) => (
        <div
          key={label}
          data-alert={
            (label === 'Produits épuisés' && empty > 0) || (label === 'Stock faible' && low > 0)
          }
        >
          <dt>{label}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

const ProductRow = memo(function ProductRow({ p, setDialog }) {
  return (
    <tr>
      <th scope="row">
        <span className="product-identity">
          <ProductThumb product={p} />
          <span className="product-name">{p.name}</span>
        </span>
      </th>
      <td>
        <StockTag p={p} />
      </td>
      <td>{formatFCFA(p.costPrice)}</td>
      <td>{formatFCFA(p.sellingPrice)}</td>
      <td>
        <Profit value={p.sellingPrice - p.costPrice} />
      </td>
      <td>{p.bundleSize ? `${p.bundleSize} pour ${formatFCFA(p.bundlePrice)}` : '—'}</td>
      <td>{p.bundleSize ? <Profit value={p.bundlePrice - p.bundleSize * p.costPrice} /> : '—'}</td>
      <td>
        <CatalogActions row={p} products setDialog={setDialog} />
      </td>
    </tr>
  );
});

export default function CatalogPage({ products = false }) {
  const cats = useCategories(),
    inventory = useProducts();
  const {
      user: { uid },
    } = useAuth(),
    { runWrite } = useOutletContext();
  const [dialog, setDialog] = useState(null),
    [exportError, setExportError] = useState(''),
    [lowOnly, setLowOnly] = useState(false);
  const close = useCallback(() => setDialog(null), []);
  const categories = useMemo(
    () => [...cats.rows].sort((a, b) => a.name.localeCompare(b.name, 'fr')),
    [cats.rows],
  );
  const grouped = useMemo(() => {
    const groups = new Map();
    for (const product of inventory.rows) {
      if (product.archived) continue;
      if (!groups.has(product.categoryId)) groups.set(product.categoryId, []);
      groups.get(product.categoryId).push(product);
    }
    for (const group of groups.values()) group.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
    return groups;
  }, [inventory.rows]);
  const visible = useMemo(() => {
    if (!lowOnly) return grouped;
    const low = new Map();
    for (const [id, rows] of grouped) {
      const kept = rows.filter((p) => ['low', 'empty'].includes(stockLevel(p)));
      if (kept.length) low.set(id, kept);
    }
    return low;
  }, [grouped, lowOnly]);
  const noun = products ? 'un produit' : 'une catégorie',
    item = dialog?.item;
  const submit = (fn, message) => {
    if (runWrite(fn, message)) close();
  };
  const blocked = !products && item && (item.activeCount > 0 || grouped.has(item.id));
  return (
    <Page title={products ? 'Produits' : 'Catégories'}>
      <DataState sources={[cats, inventory]}>
        {products && categories.length > 0 && grouped.size > 0 && (
          <CatalogSummary categories={categories} grouped={grouped} />
        )}
        <div className="actions catalog-toolbar">
          <Button disabled={products && !categories.length} onClick={() => setDialog({})}>
            Ajouter {noun}
          </Button>
          {products && (
            <Button variant="secondary" onClick={() => setDialog({ importing: true })}>
              Importer depuis Excel
            </Button>
          )}
          {products && grouped.size > 0 && (
            <label className="toolbar-check">
              <input
                type="checkbox"
                checked={lowOnly}
                onChange={(e) => setLowOnly(e.target.checked)}
              />
              Stock faible ou épuisé uniquement
            </label>
          )}
          {products && (
            <Button
              variant="secondary"
              disabled={!inventory.rows.length}
              onClick={() => {
                try {
                  setExportError('');
                  exportCatalog(categories, inventory.rows, toBusinessDate());
                } catch (e) {
                  setExportError(`Export impossible : ${e.message}`);
                }
              }}
            >
              Exporter le catalogue (Excel)
            </Button>
          )}
        </div>
        {exportError && (
          <p role="alert" className="notice error">
            {exportError}
          </p>
        )}
        {!categories.length && (
          <NoRows title="Aucune catégorie">Créez une catégorie pour y ranger vos produits.</NoRows>
        )}
        {products && categories.length > 0 && !grouped.size && (
          <NoRows title="Aucun produit actif">
            Ajoutez votre premier produit pour commencer les ventes.
          </NoRows>
        )}
        {lowOnly && !visible.size && (
          <NoRows title="Aucun produit à réapprovisionner">
            Tous les produits sont au-dessus de leur seuil d’alerte.
          </NoRows>
        )}
        <div className={products ? 'catalog-sections' : 'category-grid'}>
          {categories.map((c) => {
            if (lowOnly && !visible.has(c.id)) return null;
            const rows = visible.get(c.id) ?? [];
            const count = c.activeCount ?? rows.length;
            const heading = (
              <div className="category-heading">
                <Monogram name={c.name} />
                <h2>{c.name}</h2>
                <span className="category-count">
                  {count} {count > 1 ? 'produits actifs' : 'produit actif'}
                </span>
              </div>
            );
            if (!products)
              return (
                <article className="panel category-card" key={c.id}>
                  {heading}
                  <CatalogActions row={c} products={false} setDialog={setDialog} />
                </article>
              );
            return (
              <article className="panel catalog-section" key={c.id}>
                {heading}
                {rows.length > 0 && (
                  <div className="scroll-table">
                    <table aria-label={`Produits : ${c.name}`} className="catalog-table">
                      <thead>
                        <tr>
                          {[
                            'Nom',
                            'Stock (unités)',
                            'Prix d’achat',
                            'Prix de vente',
                            'Bénéfice/unité',
                            'Lot',
                            'Bénéfice/lot',
                            'Actions',
                          ].map((h) => (
                            <th scope="col" key={h}>
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {rows.map((p) => (
                          <ProductRow key={p.id} p={p} setDialog={setDialog} />
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </DataState>
      {dialog?.importing && (
        <ProductImport
          uid={uid}
          categories={categories}
          products={inventory.rows}
          runWrite={runWrite}
          onClose={close}
        />
      )}
      {dialog && !dialog.importing && (
        <Modal
          open
          onClose={close}
          title={
            dialog.remove
              ? products
                ? 'Archiver le produit'
                : 'Supprimer la catégorie'
              : dialog.adjust
                ? `Corriger le stock : ${item.name}`
                : (item ? 'Modifier' : 'Ajouter') + ' ' + noun
          }
        >
          {dialog.adjust ? (
            <StockAdjustForm
              product={item}
              onSave={(change) => submit(() => adjustStock(uid, item, change), 'Stock corrigé')}
            />
          ) : dialog.remove ? (
            <>
              <p>
                {blocked
                  ? 'Cette catégorie contient des produits actifs. Déplacez-les ou archivez-les avant de la supprimer.'
                  : `Confirmer pour « ${item.name} » ? Les ventes passées ne seront pas modifiées.`}
              </p>
              <div className="actions">
                <Button variant="secondary" onClick={close}>
                  Annuler
                </Button>
                {!blocked && (
                  <Button
                    variant="danger"
                    onClick={() =>
                      submit(
                        () =>
                          products
                            ? saveProduct(uid, item, {}, true)
                            : removeCategory(uid, item.id),
                        products ? 'Produit archivé' : 'Catégorie supprimée',
                      )
                    }
                  >
                    Confirmer
                  </Button>
                )}
              </div>
            </>
          ) : products ? (
            <ProductForm
              product={item}
              categories={categories}
              onSave={(fields) =>
                submit(() => saveProduct(uid, item, fields), 'Produit enregistré')
              }
            />
          ) : (
            <CategoryForm
              category={item}
              onSave={(name) =>
                submit(() => saveCategory(uid, item?.id, name), 'Catégorie enregistrée')
              }
            />
          )}
        </Modal>
      )}
    </Page>
  );
}
