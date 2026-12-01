import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useCategories, useProducts } from '../hooks/useShop';
import { saveCategory, removeCategory, saveProduct } from '../services/shop';
import { validPrices } from '../lib/pricing';
import { makeProductPhoto } from '../lib/productPhoto';
import { formatFCFA } from '../lib/format';
import { Page, DataState, NoRows } from '../components/ShopUI';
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

export default function CatalogPage({ products = false }) {
  const cats = useCategories(),
    inventory = useProducts();
  const {
      user: { uid },
    } = useAuth(),
    { runWrite } = useOutletContext();
  const [dialog, setDialog] = useState(null);
  const close = useCallback(() => setDialog(null), []);
  const categories = [...cats.rows].sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const active = inventory.rows
    .filter((p) => !p.archived)
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  const noun = products ? 'un produit' : 'une catégorie',
    item = dialog?.item;
  const submit = (fn, message) => {
    if (runWrite(fn, message)) close();
  };
  const actions = (row) => (
    <div className="actions">
      <Button variant="secondary" onClick={() => setDialog({ item: row })}>
        {products ? 'Modifier' : 'Renommer'}
      </Button>
      <Button variant="ghost" onClick={() => setDialog({ item: row, remove: true })}>
        {products ? 'Archiver' : 'Supprimer'}
      </Button>
    </div>
  );
  const blocked =
    !products && item && (item.activeCount > 0 || active.some((p) => p.categoryId === item.id));
  return (
    <Page title={products ? 'Produits' : 'Catégories'}>
      <DataState sources={[cats, inventory]}>
        <div className="actions">
          <Button disabled={products && !categories.length} onClick={() => setDialog({})}>
            Ajouter {noun}
          </Button>
          {products && (
            <Button variant="secondary" onClick={() => setDialog({ importing: true })}>
              Importer depuis Excel
            </Button>
          )}
        </div>
        {!categories.length && (
          <NoRows title="Aucune catégorie">Créez une catégorie pour y ranger vos produits.</NoRows>
        )}
        {products && categories.length > 0 && !active.length && (
          <NoRows title="Aucun produit actif">
            Ajoutez votre premier produit pour commencer les ventes.
          </NoRows>
        )}
        {categories.map((c) => {
          const rows = active.filter((p) => p.categoryId === c.id);
          const count = c.activeCount ?? rows.length;
          const heading = (
            <div className="category-heading">
              <h2>{c.name}</h2>
              <span className="category-count">
                {count} {count > 1 ? 'produits actifs' : 'produit actif'}
              </span>
            </div>
          );
          if (!products)
            return (
              <article className="panel page-head" key={c.id}>
                {heading}
                {actions(c)}
              </article>
            );
          return (
            <article className="panel" key={c.id}>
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
                        <tr key={p.id}>
                          <th scope="row">
                            <span className="product-identity">
                              {p.photo && (
                                <img
                                  className="product-photo"
                                  src={p.photo}
                                  alt=""
                                  loading="lazy"
                                />
                              )}
                              {p.name}
                            </span>
                          </th>
                          <td>
                            <span className="stock-tag" data-empty={p.stock === 0}>
                              {p.stock ?? 'À renseigner'}
                            </span>
                          </td>
                          <td>{formatFCFA(p.costPrice)}</td>
                          <td>{formatFCFA(p.sellingPrice)}</td>
                          <td>{formatFCFA(p.sellingPrice - p.costPrice)}</td>
                          <td>
                            {p.bundleSize
                              ? `${p.bundleSize} pour ${formatFCFA(p.bundlePrice)}`
                              : '—'}
                          </td>
                          <td>
                            {p.bundleSize
                              ? formatFCFA(p.bundlePrice - p.bundleSize * p.costPrice)
                              : '—'}
                          </td>
                          <td>{actions(p)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </article>
          );
        })}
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
              : (item ? 'Modifier' : 'Ajouter') + ' ' + noun
          }
        >
          {dialog.remove ? (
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
