import { useSyncStatus } from '../hooks/useSyncStatus';

const DOT = {
  checking: 'bg-gray-500',
  synced: 'bg-green-600',
  syncing: 'bg-blue-600 animate-pulse',
  offline: 'bg-orange-500',
};

const TEXT = {
  checking: 'text-gray-700',
  synced: 'text-green-800',
  syncing: 'text-blue-800',
  offline: 'text-orange-800',
};

export default function SyncIndicator() {
  const { state, label } = useSyncStatus();
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-center gap-2 rounded-lg bg-white px-3 py-2 text-sm font-semibold ${TEXT[state]}`}
    >
      <span aria-hidden="true" className={`h-3 w-3 shrink-0 rounded-full ${DOT[state]}`} />
      {label}
    </div>
  );
}
