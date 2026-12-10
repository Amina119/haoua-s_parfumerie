import { useCallback, useState } from 'react';
import { useOutletContext } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useExpenses } from '../hooks/useShop';
import { saveExpense, removeExpense } from '../services/shop';
import { EXPENSE_CATEGORIES, sortExpenses, summarizeExpenses, validExpense } from '../lib/expenses';
import { formatBusinessDateLong, isValidBusinessDate, toBusinessDate } from '../lib/dates';
import { reportRange } from '../lib/report';
import { formatFCFA } from '../lib/format';
import { DataState, NoRows, Page } from '../components/ShopUI';
import Modal from '../components/Modal';
import Button from '../components/Button';

const monthLabel = new Intl.DateTimeFormat('fr-FR', {
  timeZone: 'UTC',
  month: 'long',
  year: 'numeric',
});

function ExpenseForm({ expense, defaultDate, onSave }) {
  const [form, setForm] = useState(() => ({
    date: expense?.date ?? defaultDate,
    category: expense?.category ?? EXPENSE_CATEGORIES[0],
    label: expense?.label ?? '',
    amount: expense?.amount ?? '',
  }));
  const [error, setError] = useState('');
  const field = (key) => ({
    name: key,
    value: form[key],
    onChange: (e) => {
      setError('');
      setForm({ ...form, [key]: e.target.value });
    },
  });
  return (
    <form
      className="shop-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        const fields = {
          date: form.date,
          category: form.category,
          label: form.label.trim(),
          amount: form.amount === '' ? null : Number(form.amount),
        };
        const invalid = (key, message) => {
          setError(message);
          e.currentTarget.elements.namedItem(key)?.focus();
        };
        if (!isValidBusinessDate(fields.date))
          return invalid('date', 'Choisissez une date valide.');
        if (!Number.isSafeInteger(fields.amount) || fields.amount <= 0)
          return invalid('amount', 'Saisissez le montant en FCFA entiers (plus de 0).');
        if (!validExpense(fields)) return invalid('label', 'Vérifiez la dépense.');
        onSave(fields);
      }}
    >
      <div className="field-grid">
        <label>
          Date
          <input required type="date" {...field('date')} />
        </label>
        <label>
          Type de dépense
          <select required {...field('category')}>
            {EXPENSE_CATEGORIES.map((c) => (
              <option key={c}>{c}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Description (facultatif)
        <input maxLength={120} placeholder="Ex. : loyer de décembre" {...field('label')} />
      </label>
      <label>
        Montant (FCFA)
        <input required type="number" step="1" min="1" {...field('amount')} />
      </label>
      <small>
        N’enregistrez pas ici l’achat de marchandises : leur coût est déjà déduit du bénéfice via le
        prix d’achat des produits.
      </small>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
      <Button type="submit">Enregistrer</Button>
    </form>
  );
}

export default function ExpensesPage() {
  const [today] = useState(toBusinessDate),
    [offset, setOffset] = useState(0),
    [dialog, setDialog] = useState(null);
  const [start] = reportRange('month', today, offset);
  const expenses = useExpenses(start, monthEnd(start));
  const {
      user: { uid },
    } = useAuth(),
    { runWrite } = useOutletContext();
  const close = useCallback(() => setDialog(null), []);
  const submit = (fn, message) => {
    if (runWrite(fn, message)) close();
  };
  const summary = summarizeExpenses(expenses.rows);
  const item = dialog?.item;
  return (
    <Page
      title="Dépenses"
      subtitle={monthLabel.format(new Date(start + 'T00:00:00Z'))}
      action={<Button onClick={() => setDialog({})}>Ajouter une dépense</Button>}
    >
      <div className="filters">
        <Button variant="secondary" onClick={() => setOffset((n) => n - 1)}>
          Mois précédent
        </Button>
        <Button variant="secondary" disabled={offset === 0} onClick={() => setOffset((n) => n + 1)}>
          Mois suivant
        </Button>
      </div>
      <DataState sources={[expenses]}>
        <dl className="totals with-expenses" aria-label="Dépenses du mois">
          <div>
            <dt>Total des dépenses</dt>
            <dd>{formatFCFA(summary.total)}</dd>
          </div>
          {summary.categories.map(({ category, amount }) => (
            <div key={category}>
              <dt>{category}</dt>
              <dd>{formatFCFA(amount)}</dd>
            </div>
          ))}
        </dl>
        {!expenses.rows.length ? (
          <NoRows title="Aucune dépense ce mois-ci">
            Ajoutez le loyer, le transport, l’électricité… pour connaître le bénéfice net.
          </NoRows>
        ) : (
          <article className="panel">
            <div className="scroll-table">
              <table aria-label="Liste des dépenses">
                <thead>
                  <tr>
                    {['Date', 'Type', 'Description', 'Montant', 'Actions'].map((h) => (
                      <th scope="col" key={h}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {sortExpenses(expenses.rows).map((e) => (
                    <tr key={e.id}>
                      <th scope="row">{formatBusinessDateLong(e.date)}</th>
                      <td>{e.category}</td>
                      <td>{e.label || '—'}</td>
                      <td>{formatFCFA(e.amount)}</td>
                      <td>
                        <div className="actions">
                          <Button variant="secondary" onClick={() => setDialog({ item: e })}>
                            Modifier
                          </Button>
                          <Button
                            variant="ghost"
                            onClick={() => setDialog({ item: e, remove: true })}
                          >
                            Supprimer
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </article>
        )}
      </DataState>
      {dialog && (
        <Modal
          open
          onClose={close}
          title={
            dialog.remove
              ? 'Supprimer la dépense'
              : item
                ? 'Modifier la dépense'
                : 'Ajouter une dépense'
          }
        >
          {dialog.remove ? (
            <>
              <p>
                Supprimer « {item.category}
                {item.label ? ` – ${item.label}` : ''} » de {formatFCFA(item.amount)} ?
              </p>
              <div className="actions">
                <Button variant="secondary" onClick={close}>
                  Annuler
                </Button>
                <Button
                  variant="danger"
                  onClick={() => submit(() => removeExpense(uid, item.id), 'Dépense supprimée')}
                >
                  Supprimer
                </Button>
              </div>
            </>
          ) : (
            <ExpenseForm
              expense={item}
              defaultDate={offset === 0 ? today : start}
              onSave={(fields) =>
                submit(() => saveExpense(uid, item?.id, fields), 'Dépense enregistrée')
              }
            />
          )}
        </Modal>
      )}
    </Page>
  );
}

/** Whole month, even the current one: rent can be dated later in the month. */
function monthEnd(first) {
  const d = new Date(first + 'T00:00:00Z');
  d.setUTCMonth(d.getUTCMonth() + 1, 0);
  return d.toISOString().slice(0, 10);
}
