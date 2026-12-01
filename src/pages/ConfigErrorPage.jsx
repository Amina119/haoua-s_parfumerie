/**
 * Shown when VITE_FIREBASE_* variables are missing so the problem is explicit.
 * @param {{ missing: string[] }} props
 */
export default function ConfigErrorPage({ missing }) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-gray-50 p-4">
      <div role="alert" className="w-full max-w-xl rounded-2xl bg-white p-8 shadow-lg">
        <h1 className="text-2xl font-bold text-red-800">Configuration manquante</h1>
        <p className="mt-3 text-base text-gray-800">
          L&apos;application n&apos;est pas reliée à Firebase. Copiez <code>.env.example</code> en{' '}
          <code>.env.local</code> et renseignez les variables suivantes :
        </p>
        <ul className="mt-3 list-disc pl-6 font-mono text-base text-gray-900">
          {missing.map((name) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </div>
    </main>
  );
}
