import { useEffect, useSyncExternalStore } from 'react';
import { computeSyncState, SYNC_LABELS } from '../lib/syncState';
import { pendingWrites, trackQueuedWritesFromPreviousSession } from '../services/syncService';

function subscribeOnline(callback) {
  const offline = () => {
    pendingWrites.invalidateServerStatus();
    callback();
  };
  window.addEventListener('online', callback);
  window.addEventListener('offline', offline);
  return () => {
    window.removeEventListener('online', callback);
    window.removeEventListener('offline', offline);
  };
}

const getOnline = () => navigator.onLine;

/**
 * Current connectivity / synchronisation status for the sync indicator.
 * @returns {{ state: import('../lib/syncState').SyncState, label: string }}
 */
export function useSyncStatus() {
  const online = useSyncExternalStore(subscribeOnline, getOnline);
  const source = useSyncExternalStore(pendingWrites.subscribe, pendingWrites.snapshotSource);
  const hasPendingWrites = useSyncExternalStore(
    pendingWrites.subscribe,
    pendingWrites.hasPendingWrites,
  );

  useEffect(() => {
    trackQueuedWritesFromPreviousSession();
  }, []);

  const state = computeSyncState({ online, hasPendingWrites, source });
  return { state, label: SYNC_LABELS[state] };
}
