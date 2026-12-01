import { waitForPendingWrites } from 'firebase/firestore';
import { db } from '../firebase';

/**
 * Tracks whether local Firestore writes are still waiting for server
 * acknowledgement. Sources:
 *  - write promises issued by the service layer (resolve on server ack),
 *  - writes persisted from a previous session (via waitForPendingWrites),
 *  - snapshot metadata.hasPendingWrites reported by listeners.
 * @returns {{
 *   trackWrite: <T>(promise: Promise<T>) => Promise<T>,
 *   reportSnapshot: (sourceId: string|symbol, hasPendingWrites: boolean, fromCache: boolean) => void,
 *   clearSnapshot: (sourceId: string|symbol) => void,
 *   invalidateServerStatus: () => void,
 *   snapshotSource: () => 'unknown'|'cache'|'server',
 *   hasPendingWrites: () => boolean,
 *   subscribe: (listener: () => void) => () => void,
 * }}
 */
export function createPendingWritesTracker() {
  let inFlight = 0;
  const cachedSources = new Map();
  const pendingSnapshots = new Set();
  /** @type {Set<() => void>} */
  const listeners = new Set();

  const notify = () => listeners.forEach((l) => l());

  return {
    trackWrite(promise) {
      inFlight += 1;
      notify();
      const done = () => {
        inFlight -= 1;
        notify();
      };
      promise.then(done, done);
      return promise;
    },
    reportSnapshot(sourceId, hasPending, fromCache) {
      const had = pendingSnapshots.has(sourceId);
      if (hasPending === had && cachedSources.get(sourceId) === fromCache) return;
      cachedSources.set(sourceId, fromCache);
      if (hasPending) pendingSnapshots.add(sourceId);
      else pendingSnapshots.delete(sourceId);
      notify();
    },
    clearSnapshot(sourceId) {
      const hadPending = pendingSnapshots.delete(sourceId);
      if (cachedSources.delete(sourceId) || hadPending) notify();
    },
    invalidateServerStatus() {
      cachedSources.clear();
      notify();
    },
    snapshotSource() {
      if (!cachedSources.size) return 'unknown';
      return [...cachedSources.values()].some(Boolean) ? 'cache' : 'server';
    },
    hasPendingWrites() {
      return inFlight > 0 || pendingSnapshots.size > 0;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const pendingWrites = createPendingWritesTracker();

/**
 * Tracks writes left in the offline queue by a previous session so the
 * indicator shows "Synchronisation…" until they reach the server.
 */
export function trackQueuedWritesFromPreviousSession() {
  if (!db) return;
  // Rejects if the user signs out before the queue drains; the tracker only needs settlement.
  pendingWrites.trackWrite(waitForPendingWrites(db)).catch(() => {});
}
