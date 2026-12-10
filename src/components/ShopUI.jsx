import EmptyState from './EmptyState';
import { formatFCFA } from '../lib/format';

export function Page({ title, subtitle, action, children }) {
  return (
    <section className="shop">
      <header className="page-head">
        <div>
          <p className="eyebrow">Espace boutique</p>
          <h1>{title}</h1>
          {subtitle && <p className="page-subtitle">{subtitle}</p>}
        </div>
        {action}
      </header>
      {children}
    </section>
  );
}
const initial = (name) => name.trim().charAt(0).toUpperCase();

export function Monogram({ name }) {
  return (
    <span className="category-monogram" aria-hidden="true">
      {initial(name)}
    </span>
  );
}

export function ProductThumb({ product }) {
  return product.photo ? (
    <img className="product-photo" src={product.photo} alt="" loading="lazy" />
  ) : (
    <span className="product-photo placeholder" aria-hidden="true">
      {initial(product.name)}
    </span>
  );
}

export function Profit({ value }) {
  return (
    <span className="profit" data-loss={value < 0}>
      {formatFCFA(value)}
    </span>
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
export function Totals({ totals, daily = false, expenses = null }) {
  const withExpenses = expenses !== null;
  return (
    <dl
      aria-label={daily ? 'Totaux du jour' : 'Totaux du rapport'}
      className={'totals ' + (daily ? 'daily' : '') + (withExpenses ? ' with-expenses' : '')}
    >
      {[
        ['Articles vendus', totals.items],
        ['Total des ventes', formatFCFA(totals.amount)],
        [
          daily ? 'Bénéfice du jour' : withExpenses ? 'Bénéfice brut' : 'Bénéfice total',
          formatFCFA(totals.profit),
        ],
        ...(withExpenses
          ? [
              ['Dépenses', formatFCFA(expenses)],
              ['Bénéfice net', formatFCFA(totals.profit - expenses)],
            ]
          : []),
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
