import { useState, useEffect } from 'react';
import { BarChart, Bar, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useReport } from '../hooks/useShop';
import { formatBusinessDateLong, isValidBusinessDate, toBusinessDate } from '../lib/dates';
import { reportRange } from '../lib/report';
import { exportReport } from '../lib/workbook';
import { summarize } from '../lib/pricing';
import { formatFCFA } from '../lib/format';
import { DataState, NoRows, Page, Totals } from '../components/ShopUI';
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
  const report = summarize(sales.rows),
    [error, setError] = useState('');
  function download() {
    try {
      setError('');
      exportReport(report, sales.rows, start, end);
    } catch (e) {
      setError(`Export impossible : ${e.message}`);
    }
  }
  return (
    <Page title="Rapports">
      <DataState sources={[overview]}>
        <dl className="totals" aria-label="Chiffre d’affaires à ce jour">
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
            <p>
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
        <p role="alert">Choisissez deux dates valides, dans l’ordre chronologique.</p>
      ) : (
        <DataState sources={[sales]}>
          <Totals totals={report.totals} />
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
                      <CartesianGrid vertical={false} stroke="#e9ddd6" strokeDasharray="3 5" />
                      <XAxis dataKey="date" />
                      <YAxis width={75} />
                      <Tooltip formatter={(v) => [formatFCFA(Number(v)), 'Ventes']} />
                      <Bar
                        dataKey="amount"
                        fill="#84445e"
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
                          <th scope="row">{p.name}</th>
                          <td>{p.singles}</td>
                          <td>{p.packs}</td>
                          <td>{formatFCFA(p.amount)}</td>
                          <td>{formatFCFA(p.profit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </article>
              <Button onClick={download}>Exporter en Excel</Button>
              {error && <p role="alert">{error}</p>}
            </>
          )}
        </DataState>
      )}
    </Page>
  );
}
