import {
  collection,
  deleteDoc,
  doc,
  increment,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db } from '../firebase';
import { pendingWrites } from './syncService';
import { validExpense } from '../lib/expenses';
import { ADJUSTMENT_REASONS } from '../lib/stock';

const records = (uid, name) => collection(db, 'users', uid, name);
const record = (uid, name, id) => doc(records(uid, name), id);

export function subscribeRecords(uid, name, start, end, receive, fail) {
  const base = records(uid, name);
  const target = ['sales', 'expenses', 'adjustments'].includes(name)
    ? query(base, where('date', '>=', start), where('date', '<=', end))
    : base;
  const source = Symbol(name);
  let rows, lastCached;
  const stop = onSnapshot(
    target,
    { includeMetadataChanges: true },
    (snapshot) => {
      pendingWrites.reportSnapshot(
        source,
        snapshot.metadata.hasPendingWrites,
        snapshot.metadata.fromCache,
      );
      const cached = snapshot.metadata.fromCache;
      const changes = rows && snapshot.docChanges();
      if (!rows) {
        rows = snapshot.docs.map((d) => ({ ...d.data(), id: d.id }));
      } else if (changes.length) {
        rows = rows.slice();
        for (const { type, doc, oldIndex, newIndex } of changes) {
          if (type !== 'added') rows.splice(oldIndex, 1);
          if (type !== 'removed') rows.splice(newIndex, 0, { ...doc.data(), id: doc.id });
        }
      } else if (lastCached === cached) return;
      lastCached = cached;
      receive(rows, cached);
    },
    (error) => {
      pendingWrites.clearSnapshot(source);
      fail(error);
    },
  );
  return () => {
    stop();
    pendingWrites.clearSnapshot(source);
  };
}

export function saveCategory(uid, id, name) {
  if (id) return updateDoc(record(uid, 'categories', id), { name });
  return setDoc(doc(records(uid, 'categories')), {
    name,
    activeCount: 0,
    createdAt: serverTimestamp(),
  });
}
export const removeCategory = (uid, id) => deleteDoc(record(uid, 'categories', id));

/** @param {{date:string,category:string,label:string,amount:number}} fields */
export function saveExpense(uid, id, fields) {
  if (!validExpense(fields)) throw new Error('Dépense invalide.');
  const values = { ...fields, updatedAt: serverTimestamp() };
  if (id) return updateDoc(record(uid, 'expenses', id), values);
  return setDoc(doc(records(uid, 'expenses')), { ...values, createdAt: serverTimestamp() });
}
export const removeExpense = (uid, id) => deleteDoc(record(uid, 'expenses', id));

// Keep the deletion guard and product change atomic, even in the offline queue.
export function saveProduct(uid, previous, fields, archived = false) {
  const batch = writeBatch(db);
  const ref = previous ? record(uid, 'products', previous.id) : doc(records(uid, 'products'));
  const values = { ...fields, archived, updatedAt: serverTimestamp() };
  if ('stock' in fields) {
    if (!Number.isSafeInteger(fields.stock) || fields.stock < 0)
      throw new Error('Le stock doit être un nombre entier positif ou nul.');
    if (previous && previous.stock != null) values.stock = increment(fields.stock);
  }
  if (previous) batch.update(ref, values);
  else batch.set(ref, { ...values, createdAt: serverTimestamp() });
  const before = previous?.categoryId,
    after = archived ? null : fields.categoryId;
  if (before !== after) {
    if (before)
      batch.update(record(uid, 'categories', before), {
        activeCount: increment(-1),
        lastProduct: ref.id,
      });
    if (after)
      batch.update(record(uid, 'categories', after), {
        activeCount: increment(1),
        lastProduct: ref.id,
      });
  }
  return batch.commit();
}

/**
 * Remove or add units outside a sale (breakage, loss, stock count), with a dated record of why.
 * @param {string} uid @param {object} product @param {{date:string,delta:number,reason:string,note:string}} change
 */
export function adjustStock(uid, product, { date, delta, reason, note }) {
  if (
    !Number.isSafeInteger(delta) ||
    delta === 0 ||
    !ADJUSTMENT_REASONS.includes(reason) ||
    note.length > 120 ||
    product.archived
  )
    throw new Error('Correction de stock invalide.');
  if (!Number.isSafeInteger(product.stock) || product.stock + delta < 0)
    throw new Error('Le stock ne peut pas devenir négatif.');
  const batch = writeBatch(db);
  const ref = doc(records(uid, 'adjustments'));
  batch.update(record(uid, 'products', product.id), {
    stock: increment(delta),
    lastAdjustmentId: ref.id,
    updatedAt: serverTimestamp(),
  });
  batch.set(ref, {
    date,
    productId: product.id,
    productName: product.name,
    reason,
    note,
    delta,
    costPrice: product.costPrice,
    createdAt: serverTimestamp(),
  });
  return batch.commit();
}

export function changeSale(uid, date, product, categoryName, sale, field, delta) {
  if (
    !['singles', 'packs'].includes(field) ||
    ![-1, 1].includes(delta) ||
    (delta < 0 && !(sale?.[field] > 0)) ||
    (field === 'packs' && !(sale ?? product).bundleSize)
  )
    throw new Error('Modification de quantité invalide.');
  const ref = record(uid, 'sales', `${date}_${product.id}`);
  const units = field === 'packs' ? (sale ?? product).bundleSize : 1;
  if (!Number.isSafeInteger(product.stock))
    throw new Error('Renseignez le stock actuel dans Produits avant de modifier les ventes.');
  if (delta > 0 && product.stock < units) throw new Error('Stock insuffisant pour cette vente.');
  const batch = writeBatch(db);
  batch.update(record(uid, 'products', product.id), {
    stock: increment(-delta * units),
    lastSaleId: ref.id,
    updatedAt: serverTimestamp(),
  });
  const change = { [field]: increment(delta), updatedAt: serverTimestamp() };
  if (sale) {
    batch.update(ref, change);
    return batch.commit();
  }
  const {
    name: productName,
    categoryId,
    costPrice,
    sellingPrice,
    bundleSize,
    bundlePrice,
  } = product;
  batch.set(
    ref,
    {
      date,
      productId: product.id,
      productName,
      categoryId,
      categoryName,
      costPrice,
      sellingPrice,
      bundleSize,
      bundlePrice,
      singles: increment(0),
      packs: increment(0),
      ...change,
    },
    { merge: true },
  );
  return batch.commit();
}
