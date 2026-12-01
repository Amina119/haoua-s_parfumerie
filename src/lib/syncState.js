/** @typedef {'synced' | 'syncing' | 'offline' | 'checking'} SyncState */

/**
 * Derives the sync indicator state. Being offline takes precedence: pending
 * writes will be sent once connectivity returns.
 * @param {{ online: boolean, hasPendingWrites: boolean, source: 'unknown'|'cache'|'server' }} input
 * @returns {SyncState}
 */
export function computeSyncState({ online, hasPendingWrites, source }) {
  if (!online || source === 'cache') return 'offline';
  if (source !== 'server') return 'checking';
  if (hasPendingWrites) return 'syncing';
  return 'synced';
}

/** French labels for each sync state. */
export const SYNC_LABELS = {
  checking: 'Vérification de la connexion…',
  synced: 'En ligne – synchronisé',
  syncing: 'Synchronisation…',
  offline: 'Hors ligne – sera synchronisé',
};
