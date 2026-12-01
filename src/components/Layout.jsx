import { useCallback, useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Button from './Button';
import Modal from './Modal';
import SyncIndicator from './SyncIndicator';

const NAV_ITEMS = [
  { to: '/ventes', label: 'Ventes du jour' },
  { to: '/produits', label: 'Produits' },
  { to: '/categories', label: 'CatÃ©gories' },
  { to: '/rapports', label: 'Rapports' },
];

const navClass = ({ isActive }) =>
  `flex min-h-11 items-center rounded-lg px-4 py-2 text-base font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white ${
    isActive ? 'bg-white text-brand-800' : 'text-white hover:bg-brand-700'
  }`;

export default function Layout() {
  const { signOut } = useAuth();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState('');
  const closeConfirm = useCallback(() => setConfirmOpen(false), []);

  const handleSignOut = async () => {
    setError('');
    try {
      await signOut();
    } catch {
      setError('La dÃ©connexion a Ã©chouÃ©. Veuillez rÃ©essayer.');
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 md:flex-row">
      <aside className="flex shrink-0 flex-col gap-4 bg-brand-800 p-4 text-white md:sticky md:top-0 md:h-screen md:w-64">
        <p className="text-xl font-bold leading-tight">Haoua&apos;s Parfumerie</p>
        <nav aria-label="Navigation principale">
          <ul className="flex flex-wrap gap-1 md:flex-col">
            {NAV_ITEMS.map((item) => (
              <li key={item.to}>
                <NavLink to={item.to} className={navClass}>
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
            DÃ©connexion
          </button>
        </div>
      </aside>

      <main className="min-w-0 flex-1 p-4 md:p-8">
        <Outlet />
      </main>

      <Modal
        open={confirmOpen}
        title="Se dÃ©connecter ?"
        onClose={closeConfirm}
        footer={
          <>
            <Button variant="secondary" onClick={closeConfirm}>
              Annuler
            </Button>
            <Button variant="danger" onClick={handleSignOut}>
              Se dÃ©connecter
            </Button>
          </>
        }
      >
        <p>
          Pour vous reconnecter, une connexion internet sera nÃ©cessaire. Si vous travaillez hors
          ligne, restez connectÃ©e.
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
