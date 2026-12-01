import { useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import Button from '../components/Button';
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
    <main className="flex min-h-screen items-center justify-center bg-brand-50 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-2xl font-bold text-brand-800">Haoua&apos;s Parfumerie</h1>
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
            {submitting ? 'Connexionâ€¦' : 'Se connecter'}
          </Button>
        </form>
      </div>
    </main>
  );
}
