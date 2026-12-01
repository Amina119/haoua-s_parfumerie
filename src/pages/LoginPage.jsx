import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import Button from '../components/Button';
import PerfumeIllustration from '../components/PerfumeIllustration';
import FullScreenLoader from '../components/FullScreenLoader';
import { useAuth } from '../hooks/useAuth';
import { authErrorMessage } from '../lib/authErrors';

const inputClass =
  'mt-1 block min-h-11 w-full rounded-lg border border-gray-400 bg-white px-3 py-2 text-base text-gray-900 focus:border-brand-600 focus:outline-none focus:ring-2 focus:ring-brand-500';

export default function LoginPage() {
  const { user, initializing, signIn } = useAuth();
  const location = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (initializing) return <FullScreenLoader />;
  if (user) {
    const from = location.state?.from?.pathname ?? '/ventes';
    return <Navigate to={from} replace />;
  }

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Veuillez saisir votre adresse e-mail et votre mot de passe.');
      return;
    }
    setSubmitting(true);
    try {
      await signIn(email, password);
    } catch (err) {
      setError(authErrorMessage(err));
      setSubmitting(false);
    }
  };

  return (
    <main className="login-stage">
      <div className="login-card">
        <header className="login-brand">
          <span className="eyebrow">Yaoundé · Cameroun</span>
          <h1>
            Haoua&apos;s <span>Parfumerie</span>
          </h1>
          <PerfumeIllustration />
          <p className="collection-note">Parfums · Huiles · Savons</p>
        </header>
        <div className="login-form-panel">
          <p className="eyebrow">Espace boutique</p>
          <h2>Connexion</h2>
          <p className="mt-1 text-base text-gray-700">Connectez-vous pour continuer.</p>

          <form className="mt-6 flex flex-col gap-5" onSubmit={handleSubmit} noValidate>
            <label className="block text-base font-semibold text-gray-900">
              Adresse e-mail
              <input
                type="email"
                autoComplete="username"
                className={inputClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={submitting}
              />
            </label>
            <label className="block text-base font-semibold text-gray-900">
              Mot de passe
              <input
                type="password"
                autoComplete="current-password"
                className={inputClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={submitting}
              />
            </label>

            {error && (
              <p
                role="alert"
                className="rounded-lg bg-red-50 p-3 text-base font-semibold text-red-800"
              >
                {error}
              </p>
            )}

            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? 'Connexion…' : 'Se connecter'}
            </Button>
          </form>
        </div>
      </div>
    </main>
  );
}
