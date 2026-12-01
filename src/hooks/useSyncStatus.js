import { useEffect, useSyncExternalStore } from 'react';
import { computeSyncState, SYNC_LABELS } from '../lib/syncState';
import { pendingWrites, trackQueuedWritesFromPreviousSession } from '../services/syncService';

function subscribeOnline(callback) {
  window.addEventListener('online', callback);
  window.addEventListener('offline', callback);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', callback);
  };
}

const getOnline = () => navigator.onLine;

/**
 * Current connectivity / synchronisation status for the sync indicator.
 * @returns {{ state: import('../lib/syncState').SyncState, label: string }}
 */
export function useSyncStatus() {
  const online = useSyncExternalStore(subscribeOnline, getOnline);
  const hasPendingWrites = useSyncExternalStore(
    pendingWrites.subscribe,
    pendingWrites.hasPendingWrites,
  );

  useEffect(() => {
    trackQueuedWritesFromPreviousSession();
  }, []);

  const state = computeSyncState({ online, hasPendingWrites });
  return { state, label: SYNC_LABELS[state] };
}
