import EmptyState from './EmptyState';
import { formatFCFA } from '../lib/format';

export function Page({ title, action, children }) {
  return (
    <section className="shop">
      <header className="page-head">
        <div>
          <p className="eyebrow">Espace boutique</p>
          <h1>{title}</h1>
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
export function DataState({ sources, children }) {
  const error = sources.find((s) => s.error)?.error;
  if (error)
    return (
      <p role="alert" className="notice error">
        {error}
      </p>
    );
  if (sources.some((s) => s.loading)) return <p role="status">Chargement…</p>;
  return (
    <>
      {sources.some((s) => s.cached) && (
        <p className="notice">
          Données locales : certaines informations peuvent ne pas encore être synchronisées.
        </p>
      )}
      {children}
    </>
  );
}
export function NoRows({ title, children }) {
  return <EmptyState title={title}>{children}</EmptyState>;
}
export function Totals({ totals, daily = false }) {
  return (
    <dl
      aria-label={daily ? 'Totaux du jour' : 'Totaux du rapport'}
      className={'totals ' + (daily ? 'daily' : '')}
    >
      {[
        ['Articles vendus', totals.items],
        ['Total des ventes', formatFCFA(totals.amount)],
        [daily ? 'Bénéfice du jour' : 'Bénéfice total', formatFCFA(totals.profit)],
      ].map(([label, value]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Counter({ label, value, onChange, disabled = false, cannotAdd = false }) {
  return (
    <div className="counter" role="group" aria-label={label}>
      <span>{label}</span>
      <button
        type="button"
        aria-label={`Diminuer : ${label}`}
        disabled={!value || disabled}
        onClick={() => onChange(-1)}
      >
        −
      </button>
      <strong>{value}</strong>
      <button
        type="button"
        aria-label={`Augmenter : ${label}`}
        disabled={disabled || cannotAdd}
        onClick={() => onChange(1)}
      >
        +
      </button>
    </div>
  );
}
