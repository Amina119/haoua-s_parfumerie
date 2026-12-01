import EmptyState from '../components/EmptyState';

/**
 * Temporary page for screens delivered in later phases.
 * @param {{ title: string }} props
 */
export default function PlaceholderPage({ title }) {
  return (
    <section className="flex flex-col gap-6">
      <h1 className="text-3xl font-bold text-gray-900">{title}</h1>
      <EmptyState title="Bientôt disponible">
        Cet écran sera ajouté dans une prochaine étape.
      </EmptyState>
    </section>
  );
}
