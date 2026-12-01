import { useEffect, useState, useSyncExternalStore } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { pendingWrites } from '../services/syncService';
import Button from './Button';

export default function AppUpdate() {
  const [registration, setRegistration] = useState(null);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [checking, setChecking] = useState(false);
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
  async function checkNow() {
    setError('');
    setMessage('');
    if (!navigator.onLine) {
      setError('Vous êtes hors ligne. Reconnectez-vous pour vérifier les mises à jour.');
      return;
    }
    if (!registration) {
      setError('Vérification indisponible. Rouvrez l’application avec internet.');
      return;
    }
    setChecking(true);
    try {
      if (!registration.installing && !registration.waiting) await registration.update();
      const worker = registration.installing;
      if (worker) {
        setMessage('Téléchargement de la mise à jour…');
        await new Promise((resolve, reject) => {
          const changed = () => {
            if (['installed', 'activating', 'activated', 'redundant'].includes(worker.state)) {
              worker.removeEventListener('statechange', changed);
              if (worker.state === 'redundant') reject(new Error('Installation interrompue'));
              else resolve();
            }
          };
          worker.addEventListener('statechange', changed);
          changed();
        });
      }
      setMessage(registration.waiting ? '' : 'Votre application est à jour.');
    } catch {
      setMessage('');
      setError('Impossible de vérifier les mises à jour pour le moment. Réessayez avec internet.');
    } finally {
      setChecking(false);
    }
  }
  useEffect(() => {
    if (!registration) return;
    const check = () => {
      if (navigator.onLine && !registration.installing) {
        registration
          .update()
          .then(() => setError(''))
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
  return (
    <aside className="notice actions" aria-label="Mises à jour de l’application">
      <Button variant="secondary" disabled={checking} onClick={checkNow}>
        {checking ? 'Vérification en cours…' : 'Vérifier les mises à jour'}
      </Button>
      <span role="status">
        {error || message || (ready && 'Application prête à être ouverte hors ligne.')}
      </span>
      {(error || message || ready) && (
        <Button
          variant="ghost"
          onClick={() => {
            setError('');
            setMessage('');
            setReady(false);
          }}
        >
          Fermer
        </Button>
      )}
    </aside>
  );
}
