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

const records = (uid, name) => collection(db, 'users', uid, name);
const record = (uid, name, id) => doc(records(uid, name), id);

export function subscribeRecords(uid, name, start, end, receive, fail) {
  const base = records(uid, name);
  const target =
    name === 'sales' ? query(base, where('date', '>=', start), where('date', '<=', end)) : base;
  const source = Symbol(name);
  const stop = onSnapshot(
    target,
    { includeMetadataChanges: true },
    (snapshot) => {
      pendingWrites.reportSnapshot(source, snapshot.metadata.hasPendingWrites);
      receive(
        snapshot.docs.map((d) => ({ ...d.data(), id: d.id })),
        snapshot.metadata.fromCache,
      );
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

// Keep the deletion guard and product change atomic, even in the offline queue.
export function saveProduct(uid, previous, fields, archived = false) {
  const batch = writeBatch(db);
  const ref = previous ? record(uid, 'products', previous.id) : doc(records(uid, 'products'));
  const values = { ...fields, archived, updatedAt: serverTimestamp() };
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

export function changeSale(uid, date, product, categoryName, sale, field, delta) {
  if (
    !['singles', 'packs'].includes(field) ||
    ![-1, 1].includes(delta) ||
    (delta < 0 && !(sale?.[field] > 0)) ||
    (field === 'packs' && !(sale ?? product).bundleSize)
  )
    throw new Error('Modification de quantité invalide.');
  const ref = record(uid, 'sales', `${date}_${product.id}`);
  const change = { [field]: increment(delta), updatedAt: serverTimestamp() };
  if (sale) return updateDoc(ref, change);
  const {
    name: productName,
    categoryId,
    costPrice,
    sellingPrice,
    bundleSize,
    bundlePrice,
  } = product;
  return setDoc(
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
}
