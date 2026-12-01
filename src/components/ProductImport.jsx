import { useState, useRef } from 'react';
import Button from './Button';
import Modal from './Modal';
import { readProductSheet, validateProductRows } from '../lib/productImport';
import { saveProduct } from '../services/shop';
import { shopError } from '../hooks/useShop';

export default function ProductImport({ uid, categories, products, runWrite, onClose }) {
  const [rows, setRows] = useState([]),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false);
  const selection = useRef(0),
    submitted = useRef(false);
  const { entries, errors } = validateProductRows(rows, categories, products);
  async function select(file) {
    const request = ++selection.current;
    setError('');
    setRows([]);
    setLoading(false);
    if (!file) return;
    if (!/\.xlsx$/i.test(file.name) || file.size > 2 * 1024 * 1024) {
      setError('Choisissez un fichier .xlsx de 2 Mo maximum.');
      return;
    }
    setLoading(true);
    try {
      const result = readProductSheet(await file.arrayBuffer());
      if (request === selection.current) setRows(result);
    } catch (e) {
      if (request === selection.current) setError(`Lecture impossible. ${e.message}`);
    } finally {
      if (request === selection.current) setLoading(false);
    }
  }
  function confirm() {
    if (submitted.current || !entries.length || errors.length) return;
    submitted.current = true;
    runWrite(async () => {
      const results = await Promise.allSettled(
        entries.map(async ({ fields }) => saveProduct(uid, null, fields)),
      );
      const failed = results.flatMap((r, i) =>
        r.status === 'rejected' ? [`Ligne ${entries[i].line} : ${shopError(r.reason)}`] : [],
      );
      if (failed.length)
        throw new Error(
          `${results.length - failed.length}/${results.length} produits enregistrés. ${failed.join(' ')}`,
        );
    }, `Import de ${entries.length} produit(s)`);
    onClose();
  }
  return (
    <Modal open onClose={onClose} title="Importer des produits Excel">
      <div className="shop-form">
        <p>
          Remplissez la feuille « Produits » du modèle. L’import ajoute de nouveaux produits sans
          modifier le stock des produits existants.
        </p>
        <a className="font-semibold text-brand-700 underline" href="/modele-produits.xlsx" download>
          Télécharger le modèle Excel
        </a>
        <label>
          Fichier Excel (.xlsx)
          <input type="file" accept=".xlsx" onChange={(e) => select(e.target.files[0])} />
        </label>
        {loading && <p role="status">Lecture du fichier…</p>}
        {error && (
          <p role="alert" className="notice error">
            {error}
          </p>
        )}
        {errors.length > 0 && (
          <div role="alert" className="notice error">
            <strong>Aucun produit importé. Corrigez le fichier :</strong>
            <ul>
              {errors.map((msg) => (
                <li key={msg}>{msg}</li>
              ))}
            </ul>
          </div>
        )}
        {entries.length > 0 && !errors.length && (
          <div>
            <h3 className="font-semibold">Aperçu : {entries.length} produit(s)</h3>
            <ul className="max-h-44 overflow-auto">
              {entries.map(({ line, fields, category }) => (
                <li key={line}>
                  {fields.name} · {category} · Stock : {fields.stock}
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="actions">
          <Button variant="secondary" onClick={onClose}>
            Annuler
          </Button>
          <Button disabled={loading || !entries.length || !!errors.length} onClick={confirm}>
            Confirmer l’import
          </Button>
        </div>
      </div>
    </Modal>
  );
}
