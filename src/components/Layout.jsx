import { useCallback, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Button from './Button';
import Modal from './Modal';
import SyncIndicator from './SyncIndicator';
import ShopIcon from './ShopIcon';
import { pendingWrites } from '../services/syncService';
import { shopError } from '../hooks/useShop';

const NAV_ITEMS = [
  { to: '/ventes', label: 'Ventes du jour', icon: 'sales' },
  { to: '/produits', label: 'Produits', icon: 'bottle' },
  { to: '/categories', label: 'Catégories', icon: 'categories' },
  { to: '/depenses', label: 'Dépenses', icon: 'expenses' },
  { to: '/rapports', label: 'Rapports', icon: 'reports' },
];

const navClass = ({ isActive }) =>
  `flex min-h-11 items-center rounded-lg px-4 py-2 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
    isActive ? 'bg-white text-brand-800' : 'text-white hover:bg-brand-700'
  }`;

export default function Layout() {
  const { signOut } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState(null);
  const runWrite = (operation, message) => {
    try {
      const promise = pendingWrites.trackWrite(operation());
      if (message) setNotice({ message: `${message} — en attente de synchronisation.` });
      promise.then(
        () => {
          if (message)
            setNotice((n) =>
              n?.message === `${message} — en attente de synchronisation.` ? { message } : n,
            );
        },
        (err) => setNotice({ error: true, message: shopError(err) }),
      );
      return true;
    } catch (err) {
      setNotice({ error: true, message: shopError(err) });
      return false;
    }
  };
  const closeConfirm = useCallback(() => setConfirmOpen(false), []);

  const handleSignOut = async () => {
    setError('');
    try {
      await signOut();
    } catch {
      setError('La déconnexion a échoué. Veuillez réessayer.');
    }
  };

  return (
    <div className="boutique-shell flex min-h-screen flex-col md:flex-row">
      <aside className="boutique-sidebar flex shrink-0 flex-col gap-4 p-4 text-white md:sticky md:top-0 md:h-screen md:w-64">
        <p className="wordmark">
          <span className="brand-seal">
            <ShopIcon />
          </span>
          <span>
            Haoua&apos;s <small>Parfumerie</small>
          </span>
        </p>
        <nav aria-label="Navigation principale">
          <ul className="flex flex-wrap gap-1 md:flex-col">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={navClass}>
                  <ShopIcon name={item.icon} />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <div className="flex flex-col gap-3 md:mt-auto">
          <SyncIndicator />
          <button
            type="button"
            onClick={() => setConfirmOpen(true)}
            className="flex min-h-11 items-center rounded-lg px-4 py-2 text-left text-base font-semibold text-white hover:bg-brand-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            Déconnexion
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 md:p-8">
        {notice && (
          <div
            role={notice.error ? 'alert' : 'status'}
            className={'notice ' + (notice.error ? 'error' : '')}
          >
            {notice.message}{' '}
            <button
              type="button"
              aria-label="Fermer la notification"
              onClick={() => setNotice(null)}
            >
              ×
            </button>
          </div>
        )}
        <Outlet context={{ runWrite }} />
      </main>

      <Modal
        open={confirmOpen}
        title="Se déconnecter ?"
        onClose={closeConfirm}
        footer={
          <>
            <Button variant="secondary" onClick={closeConfirm}>
              Annuler
            </Button>
            <Button variant="danger" onClick={handleSignOut}>
              Se déconnecter
            </Button>
          </>
        }
      >
        <p>
          Pour vous reconnecter, une connexion internet sera nécessaire. Si vous travaillez hors
          ligne, restez connectée.
        </p>
        {error && (
          <p role="alert" className="mt-3 font-semibold text-red-700">
            {error}
          </p>
        )}
      </Modal>
    </div>
  );
}
