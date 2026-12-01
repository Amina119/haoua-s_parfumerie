/** @typedef {'synced' | 'syncing' | 'offline'} SyncState */

/**
 * Derives the sync indicator state. Being offline takes precedence: pending
 * writes will be sent once connectivity returns.
 * @param {{ online: boolean, hasPendingWrites: boolean }} input
 * @returns {SyncState}
 */
export function computeSyncState({ online, hasPendingWrites }) {
  if (!online) return 'offline';
  if (hasPendingWrites) return 'syncing';
  return 'synced';
}

/** French labels for each sync state. */
export const SYNC_LABELS = {
  synced: 'En ligne – synchronisé',
  syncing: 'Synchronisation…',
  offline: 'Hors ligne – sera synchronisé',
};
