// @vitest-environment node
import { afterAll, expect, it, vi } from 'vitest';
import {
  collection,
  doc,
  getDocFromServer,
  getDocFromCache,
  serverTimestamp,
  getDocs,
  disableNetwork,
  enableNetwork,
  updateDoc,
  terminate,
} from 'firebase/firestore';
import { deleteApp } from 'firebase/app';

vi.mock('../firebase', async () => {
  const { initializeApp } = await import('firebase/app');
  const { getFirestore, connectFirestoreEmulator } = await import('firebase/firestore');
  const app = initializeApp({ projectId: 'demo-parfumerie' }),
    db = getFirestore(app);
  const [host, port] = process.env.FIRESTORE_EMULATOR_HOST.split(':');
  connectFirestoreEmulator(db, host, Number(port), { mockUserToken: { sub: 'shop-owner' } });
  return { app, db };
});

afterAll(async () => {
  if (process.env.FIRESTORE_EMULATOR_HOST) {
    const { db, app } = await import('../firebase');
    await terminate(db);
    await deleteApp(app);
  }
});

it.skipIf(!process.env.FIRESTORE_EMULATOR_HOST)(
  'syncs offline sales, keeps snapshots, enforces ownership and category deletion guards',
  async () => {
    const { db } = await import('../firebase');
    const { saveCategory, removeCategory, saveProduct, changeSale } = await import('./shop');
    const uid = 'shop-owner';
    const docs = (name) => collection(db, 'users', uid, name);
    const get = async (name, id) => (await getDocFromServer(doc(docs(name), id))).data();
    await saveCategory(uid, null, 'Savons');
    const categoryId = (await getDocs(docs('categories'))).docs[0].id;
    const fields = {
      name: 'Savon',
      stock: 4,
      categoryId,
      costPrice: 250,
      sellingPrice: 350,
      bundleSize: 3,
      bundlePrice: 1000,
    };
    await saveProduct(uid, null, fields);
    const product = { ...fields, id: (await getDocs(docs('products'))).docs[0].id };
    const ref = doc(docs('products'), product.id);
    const photo = 'data:image/jpeg;base64,/9j/2Q==';
    await updateDoc(ref, { photo, updatedAt: serverTimestamp() });
    expect((await get('products', product.id)).photo).toBe(photo);
    for (const invalid of ['https://example.invalid/photo.jpg', photo + 'a'.repeat(98304)]) {
      await expect(
        updateDoc(ref, { photo: invalid, updatedAt: serverTimestamp() }),
      ).rejects.toMatchObject({ code: 'permission-denied' });
    }
    await expect(removeCategory(uid, categoryId)).rejects.toMatchObject({
      code: 'permission-denied',
    });
    const day = '2026-12-01',
      id = `${day}_${product.id}`;
    await disableNetwork(db);
    const first = changeSale(uid, day, product, 'Savons', null, 'packs', 1);
    const second = changeSale(uid, day, product, 'Savons', { ...fields, packs: 1 }, 'singles', 1);
    const queued = await getDocFromCache(doc(docs('sales'), id));
    expect(queued.metadata.hasPendingWrites).toBe(true);
    expect(queued.data()).toMatchObject({ singles: 1, packs: 1 });
    await enableNetwork(db);
    await Promise.all([first, second]);
    expect((await get('products', product.id)).stock).toBe(0);
    await expect(
      changeSale(uid, day, product, 'Savons', { ...fields, singles: 1, packs: 1 }, 'singles', 1),
    ).rejects.toMatchObject({ code: 'permission-denied' });
    await saveProduct(uid, product, { ...fields, stock: 0, sellingPrice: 500 });
    const sale = await get('sales', id);
    expect(sale).toMatchObject({ packs: 1, singles: 1, sellingPrice: 350 });
    await changeSale(uid, day, { ...product, stock: 0 }, 'Savons', sale, 'packs', -1);
    expect((await get('products', product.id)).stock).toBe(3);
    await updateDoc(ref, { photo: null, updatedAt: serverTimestamp() });
    expect((await get('products', product.id)).photo).toBeNull();
    await expect(
      updateDoc(doc(docs('sales'), id), { sellingPrice: 500, updatedAt: serverTimestamp() }),
    ).rejects.toMatchObject({
      code: 'permission-denied',
    });
    await expect(getDocFromServer(doc(db, 'users', 'other', 'sales', id))).rejects.toMatchObject({
      code: 'permission-denied',
    });
    await saveProduct(uid, product, {}, true);
    await removeCategory(uid, categoryId);
    expect((await get('sales', id)).bundlePrice).toBe(1000);
  },
  30000,
);
