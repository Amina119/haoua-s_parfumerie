import { describe, expect, it, vi } from 'vitest';

vi.mock('../firebase', () => ({ db: null }));

const { createPendingWritesTracker } = await import('./syncService');

describe('createPendingWritesTracker', () => {
  it('reports pending until a tracked write settles (resolve or reject)', async () => {
    const tracker = createPendingWritesTracker();
    let resolve;
    let reject;
    const ok = new Promise((r) => (resolve = r));
    const ko = new Promise((_, r) => (reject = r));

    tracker.trackWrite(ok);
    tracker.trackWrite(ko).catch(() => {});
    expect(tracker.hasPendingWrites()).toBe(true);

    resolve();
    await ok;
    expect(tracker.hasPendingWrites()).toBe(true);

    reject(new Error('permission-denied'));
    await ko.catch(() => {});
    await Promise.resolve();
    expect(tracker.hasPendingWrites()).toBe(false);
  });

  it('combines snapshot metadata from several listeners and notifies subscribers', () => {
    const tracker = createPendingWritesTracker();
    const listener = vi.fn();
    tracker.subscribe(listener);

    tracker.reportSnapshot('sales', true, false);
    tracker.reportSnapshot('products', true, true);
    tracker.reportSnapshot('sales', false, false);
    expect(tracker.hasPendingWrites()).toBe(true);
    expect(tracker.snapshotSource()).toBe('cache');

    tracker.clearSnapshot('products');
    expect(tracker.hasPendingWrites()).toBe(false);
    expect(tracker.snapshotSource()).toBe('server');
    expect(listener).toHaveBeenCalledTimes(4);

    tracker.reportSnapshot('sales', false, false);
    expect(listener).toHaveBeenCalledTimes(4);
  });
});
