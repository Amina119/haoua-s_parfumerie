import { useEffect, useState, useSyncExternalStore } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { pendingWrites } from '../services/syncService';
import Button from './Button';

export default function AppUpdate() {
  const [registration, setRegistration] = useState(null);
  const [error, setError] = useState('');
  const pending = useSyncExternalStore(pendingWrites.subscribe, pendingWrites.hasPendingWrites);
  const {
    needRefresh: [waiting],
    offlineReady: [ready, setReady],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_, reg) => setRegistration(reg),
    onRegisterError: () =>
      setError('Le mode hors ligne n’a pas pu être préparé. Rouvrez l’application avec internet.'),
  });
  useEffect(() => {
    if (!registration) return;
    const check = () => {
      if (navigator.onLine && !registration.installing) {
        registration
          .update()
          .catch(() => setError('Impossible de vérifier les mises à jour pour le moment.'));
      }
    };
    window.addEventListener('focus', check);
    const timer = setInterval(check, 60 * 60 * 1000);
    return () => {
      window.removeEventListener('focus', check);
      clearInterval(timer);
    };
  }, [registration]);
  if (waiting)
    return (
      <aside className="notice actions" role="status">
        <strong>Nouvelle version disponible</strong>
        <span>
          {pending ? 'Synchronisation en cours.' : 'Terminez votre saisie avant de mettre à jour.'}
        </span>
        <Button
          disabled={pending}
          onClick={() =>
            updateServiceWorker(true).catch(() =>
              setError('Mise à jour impossible. Réessayez avec internet.'),
            )
          }
        >
          Mettre à jour
        </Button>
        {error && <span role="alert">{error}</span>}
      </aside>
    );
  if (error || ready)
    return (
      <aside className="notice actions" role="status">
        {error || 'Application prête à être ouverte hors ligne.'}
        <Button
          variant="ghost"
          onClick={() => {
            setError('');
            setReady(false);
          }}
        >
          Fermer
        </Button>
      </aside>
    );
  return null;
}
