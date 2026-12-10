import { useState, useEffect } from 'react';
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useAdjustments, useExpenses, useReport } from '../hooks/useShop';
import { summarizeExpenses, sortExpenses } from '../lib/expenses';
import { formatBusinessDateLong, isValidBusinessDate, toBusinessDate } from '../lib/dates';
import { reportRange } from '../lib/report';
import { exportReport } from '../lib/workbook';
import { summarize } from '../lib/pricing';
import { formatFCFA } from '../lib/format';
import { DataState, NoRows, Page, Profit, Totals } from '../components/ShopUI';
import Button from '../components/Button';

export default function ReportsPage() {
  const [today, setToday] = useState(toBusinessDate),
    [period, setPeriod] = useState('today'),
    [offset, setOffset] = useState(0),
    [custom, setCustom] = useState([today, today]);
  useEffect(() => {
    const refresh = () => setToday(toBusinessDate());
    const clock = setInterval(refresh, 60000);
    window.addEventListener('focus', refresh);
    return () => {
      clearInterval(clock);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  const [weekStart] = reportRange('week', today),
    [monthStart] = reportRange('month', today);
  const overview = useReport(weekStart < monthStart ? weekStart : monthStart, today);
  const [start, end] = period === 'custom' ? custom : reportRange(period, today, offset);
  const valid = isValidBusinessDate(start) && isValidBusinessDate(end) && start <= end;
  const sales = useReport(valid ? start : '', valid ? end : '');
  const expenses = useExpenses(valid ? start : '', valid ? end : '');
  const adjustments = useAdjustments(valid ? start : '', valid ? end : '');
  const corrections = [...adjustments.rows].sort(
    (a, b) => a.date.localeCompare(b.date) || a.productName.localeCompare(b.productName, 'fr'),
  );
  const report = summarize(sales.rows),
    spent = summarizeExpenses(expenses.rows),
    [error, setError] = useState('');
  function download() {
    try {
      setError('');
      exportReport(report, sales.rows, start, end, sortExpenses(expenses.rows), corrections);
    } catch (e) {
      setError(`Export impossible : ${e.message}`);
    }
  }
  return (
    <Page title="Rapports">
      <DataState sources={[overview]}>
        <dl className="totals overview" aria-label="Chiffre d’affaires à ce jour">
          {[
            ['Ventes de la semaine', weekStart],
            ['Ventes du mois', monthStart],
          ].map(([label, from]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>
                {formatFCFA(summarize(overview.rows.filter((s) => s.date >= from)).totals.amount)}
              </dd>
              <small>Depuis le {formatBusinessDateLong(from)}</small>
            </div>
          ))}
        </dl>
      </DataState>
      <div className="filters">
        <label>
          Période
          <select
            value={period}
            onChange={(e) => {
              setPeriod(e.target.value);
              setOffset(0);
            }}
          >
            {[
              ['today', 'Aujourd’hui'],
              ['week', 'Par semaine'],
              ['month', 'Par mois'],
              ['custom', 'Personnalisé'],
            ].map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        {(period === 'week' || period === 'month') && (
          <>
            <Button variant="secondary" onClick={() => setOffset((n) => n - 1)}>
              {period === 'week' ? 'Semaine précédente' : 'Mois précédent'}
            </Button>
            <Button
              variant="secondary"
              disabled={offset === 0}
              onClick={() => setOffset((n) => n + 1)}
            >
              {period === 'week' ? 'Semaine suivante' : 'Mois suivant'}
            </Button>
            <p className="range-label">
              Du {formatBusinessDateLong(start)} au {formatBusinessDateLong(end)}
            </p>
          </>
        )}
        {period === 'custom' && (
          <>
            <label>
              Du
              <input type="date" value={start} onChange={(e) => setCustom([e.target.value, end])} />
            </label>
            <label>
              Au
              <input type="date" value={end} onChange={(e) => setCustom([start, e.target.value])} />
            </label>
          </>
        )}
      </div>
      {!valid ? (
        <p role="alert" className="notice error">
          Choisissez deux dates valides, dans l’ordre chronologique.
        </p>
      ) : (
        <DataState sources={[sales, expenses, adjustments]}>
          <Totals totals={report.totals} expenses={spent.total} />
          {corrections.length > 0 && (
            <article className="panel">
              <h2>Corrections de stock</h2>
              <div className="scroll-table">
                <table aria-label="Corrections de stock">
                  <thead>
                    <tr>
                      {['Date', 'Produit', 'Motif', 'Unités', 'Valeur (prix d’achat)'].map((h) => (
                        <th scope="col" key={h}>
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {corrections.map((a) => (
                      <tr key={a.id}>
                        <th scope="row">{formatBusinessDateLong(a.date)}</th>
                        <td>{a.productName}</td>
                        <td>
                          {a.reason}
                          {a.note ? ` – ${a.note}` : ''}
                        </td>
                        <td>{a.delta > 0 ? `+${a.delta}` : a.delta}</td>
                        <td>
                          <Profit value={a.delta * a.costPrice} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </article>
          )}
          {!report.products.length ? (
            <NoRows title="Aucune vente sur cette période">
              Choisissez une autre période ou enregistrez une vente.
            </NoRows>
          ) : (
            <>
              <article className="panel">
                <h2>Ventes par jour (FCFA)</h2>
                <div style={{ height: 260 }}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={report.days}>
                      <defs>
                        <linearGradient id="bar-fill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#9b5672" />
                          <stop offset="100%" stopColor="#5e2741" />
                        </linearGradient>
                      </defs>
                      <CartesianGrid vertical={false} stroke="#efe4de" strokeDasharray="3 5" />
                      <XAxis
                        dataKey="date"
                        tickLine={false}
                        axisLine={{ stroke: '#e4d8d1' }}
                        tick={{ fill: '#7a5a68', fontSize: 12 }}
                      />
                      <YAxis
                        width={75}
                        tickLine={false}
                        axisLine={false}
                        tick={{ fill: '#7a5a68', fontSize: 12 }}
                      />
                      <Tooltip
                        cursor={{ fill: '#f7ece6' }}
                        contentStyle={{
                          borderRadius: 12,
                          border: '1px solid #e4d8d1',
                          boxShadow: '0 10px 24px -14px #512e4299',
                        }}
                        formatter={(v) => [formatFCFA(Number(v)), 'Ventes']}
                      />
                      <Bar
                        dataKey="amount"
                        fill="url(#bar-fill)"
                        radius={[6, 6, 0, 0]}
                        maxBarSize={60}
                        isAnimationActive={false}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </article>
              <article className="panel">
                <h2>Ventes par produit</h2>
                <div className="scroll-table">
                  <table aria-label="Ventes par produit">
                    <thead>
                      <tr>
                        {['Produit', 'Unités', 'Lots', 'Montant', 'Bénéfice'].map((h) => (
                          <th scope="col" key={h}>
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {report.products.map((p) => (
                        <tr key={p.id}>
                          <th scope="row">
                            <span className="product-name">{p.name}</span>
                          </th>
                          <td>{p.singles}</td>
                          <td>{p.packs}</td>
                          <td>{formatFCFA(p.amount)}</td>
                          <td>
                            <Profit value={p.profit} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
              <div className="actions catalog-toolbar">
                <Button onClick={download}>Exporter en Excel</Button>
              </div>
              {error && (
                <p role="alert" className="notice error">
                  {error}
                </p>
              )}
            </>
          )}
        </DataState>
      )}
    </Page>
  );
}
