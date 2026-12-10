import { useMemo, useSyncExternalStore } from 'react';
import { useAuth } from './useAuth';
import { subscribeRecords } from '../services/shop';

export function shopError(error) {
  if (error.code === 'permission-denied')
    return 'Accès refusé ou modification en conflit. Vérifiez les règles Firestore et les données, puis réessayez.';
  if (error.code === 'resource-exhausted' || error.name === 'QuotaExceededError')
    return 'Quota ou espace disponible insuffisant.';
  return `Impossible de terminer l’opération : ${error.message}`;
}

function recordsStore(uid, collection, start, end) {
  let value = { rows: [], loading: true, error: '', cached: false };
  return {
    get: () => value,
    subscribe(notify) {
      if (
        ['sales', 'expenses', 'adjustments'].includes(collection) &&
        (!start || !end || start > end)
      )
        return () => {};
      return subscribeRecords(
        uid,
        collection,
        start,
        end,
        (rows, cached) => {
          value = { rows, loading: false, error: '', cached };
          notify();
        },
        (err) => {
          value = { rows: [], loading: false, error: shopError(err), cached: false };
          notify();
        },
      );
    },
  };
}
function useRecords(collection, start, end) {
  const {
    user: { uid },
  } = useAuth();
  const store = useMemo(
    () => recordsStore(uid, collection, start, end),
    [uid, collection, start, end],
  );
  return useSyncExternalStore(store.subscribe, store.get);
}
export const useCategories = () => useRecords('categories');
export const useProducts = () => useRecords('products');
export const useDailySales = (date) => useRecords('sales', date, date);
export const useReport = (start, end) => useRecords('sales', start, end);
export const useExpenses = (start, end) => useRecords('expenses', start, end);
export const useAdjustments = (start, end) => useRecords('adjustments', start, end);
