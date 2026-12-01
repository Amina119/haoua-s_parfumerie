import { expect, it, vi } from 'vitest';
import { onSnapshot } from 'firebase/firestore';
import { subscribeRecords } from './shop';

vi.mock('../firebase', () => ({ db: {} }));
vi.mock('firebase/firestore', async (load) => ({
  ...(await load()),
  collection: vi.fn(),
  onSnapshot: vi.fn(() => () => {}),
}));

it('updates a large catalog locally without rereading unchanged products on save or acknowledgement', () => {
  const receive = vi.fn();
  const stop = subscribeRecords('owner', 'products', null, null, receive, vi.fn());
  const emit = onSnapshot.mock.calls[0][2];
  const docs = Array.from({ length: 500 }, (_, i) => ({
    id: `${i}`,
    data: vi.fn(() => ({ name: `Produit ${i}` })),
  }));
  const metadata = { fromCache: true, hasPendingWrites: false };
  emit({ docs, metadata });
  const initial = receive.mock.calls[0][0];
  const edited = { id: '5', data: vi.fn(() => ({ name: 'Modifié' })) };
  const added = { id: 'new', data: vi.fn(() => ({ name: 'Nouveau' })) };
  emit({
    metadata: { ...metadata, hasPendingWrites: true },
    docChanges: () => [
      { type: 'modified', doc: edited, oldIndex: 5, newIndex: 5 },
      { type: 'removed', doc: docs[6], oldIndex: 6, newIndex: -1 },
      { type: 'added', doc: added, oldIndex: -1, newIndex: 6 },
    ],
  });
  const local = receive.mock.calls[1][0];
  expect(local[4]).toBe(initial[4]);
  expect(local[5].name).toBe('Modifié');
  expect(local[6].id).toBe('new');
  expect(initial[6].id).toBe('6');
  emit({ metadata, docChanges: () => [] });
  expect(receive).toHaveBeenCalledTimes(2);
  emit({ metadata: { ...metadata, fromCache: false }, docChanges: () => [] });
  expect(receive.mock.calls[2][0]).toBe(local);
  expect(receive.mock.calls[2][1]).toBe(false);
  expect(docs.reduce((sum, doc) => sum + doc.data.mock.calls.length, 0)).toBe(500);
  stop();
});
