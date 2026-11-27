import { Minus, Pencil, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { deleteProduct, saveProduct } from '../../api';
import { baniToInput, formatLei, parseLei } from '../../lib/format';
import { newId } from '../../lib/id';
import { CATEGORIES, type Category, type Product } from '../../types';

interface Props {
  products: Product[];
  lowStock: Product[];
  onChanged: () => void;
}

const errorText = (error: unknown) => (error instanceof Error ? error.message : String(error));

export default function ProductsTab({ products, lowStock, onChanged }: Props) {
  // Produsul deschis în formular: unul existent, unul nou sau niciunul.
  const [editing, setEditing] = useState<Product | 'nou' | null>(null);

  async function setStock(product: Product, stock: number) {
    try {
      await saveProduct({ ...product, stock: Math.max(0, stock) });
    } catch (error) {
      window.alert(`Stocul nu s-a salvat: ${errorText(error)}`);
    }
    onChanged();
  }

  async function remove(product: Product) {
    if (!window.confirm(`Ștergi produsul „${product.name}”? Comenzile vechi rămân neschimbate.`)) return;
    try {
      await deleteProduct(product.id);
    } catch (error) {
      window.alert(`Produsul nu s-a șters: ${errorText(error)}`);
    }
    onChanged();
  }

  return (
    <section className="mb-stack-lg">
      {lowStock.length > 0 && (
        <div role="alert" className="mb-note mb-note--error">
          <TriangleAlert className="mb-icon" aria-hidden />
          <div>
            <p className="mb-strong">
              Stoc scăzut la {lowStock.length === 1 ? 'un produs' : `${lowStock.length} produse`}
            </p>
            <p className="mb-muted">{lowStock.map((p) => `${p.name} (${p.stock})`).join(' · ')}</p>
          </div>
        </div>
      )}

      <div className="mb-between">
        <h2 className="mb-h2">
          Stoc & produse <span className="mb-small">({products.length})</span>
        </h2>
        <button type="button" className="mb-btn mb-btn--gold" onClick={() => setEditing('nou')}>
          <Plus className="mb-icon" aria-hidden /> Produs nou
        </button>
      </div>

      {editing && (
        <ProductForm
          key={editing === 'nou' ? 'nou' : editing.id}
          product={editing === 'nou' ? null : editing}
          onCancel={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            onChanged();
          }}
        />
      )}

      <div className="mb-card mb-table-wrap">
        <table className="mb-table" style={{ minWidth: 680 }}>
          <thead>
            <tr>
              <th>Produs</th>
              <th>Categorie</th>
              <th className="mb-right">Preț cu TVA</th>
              <th className="mb-right">TVA</th>
              <th style={{ textAlign: 'center' }}>Stoc</th>
              <th style={{ textAlign: 'center' }}>Prag</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {products.map((product) => {
              const low = product.active && product.stock <= product.lowStockThreshold;
              return (
                <tr key={product.id} className={product.active ? '' : 'mb-dim'}>
                  <td>
                    {product.name}
                    {!product.active && <span className="mb-badge" style={{ marginLeft: 8 }}>ascuns</span>}
                    <div className="mb-small">{product.description}</div>
                  </td>
                  <td className="mb-nowrap">{CATEGORIES.find((c) => c.id === product.category)?.label}</td>
                  <td className="mb-nowrap mb-right mb-num">{formatLei(product.priceBani)}</td>
                  <td className="mb-nowrap mb-right mb-num mb-muted">{product.vatPercent}%</td>
                  <td>
                    <div className="mb-row" style={{ justifyContent: 'center', gap: 6 }}>
                      <button
                        type="button"
                        className="mb-round mb-round--sm"
                        disabled={product.stock === 0}
                        onClick={() => setStock(product, product.stock - 1)}
                        aria-label={`Scade stocul pentru ${product.name}`}
                      >
                        <Minus className="mb-icon" aria-hidden />
                      </button>
                      <span className={`mb-qty-value mb-strong ${low ? 'mb-low' : ''}`} style={{ width: 36 }}>
                        {product.stock}
                      </span>
                      <button
                        type="button"
                        className="mb-round mb-round--sm"
                        onClick={() => setStock(product, product.stock + 1)}
                        aria-label={`Crește stocul pentru ${product.name}`}
                      >
                        <Plus className="mb-icon" aria-hidden />
                      </button>
                    </div>
                    {low && (
                      <div className="mb-low mb-center" style={{ fontSize: 11, marginTop: 4 }}>
                        stoc scăzut
                      </div>
                    )}
                  </td>
                  <td className="mb-num mb-muted" style={{ textAlign: 'center' }}>
                    {product.lowStockThreshold}
                  </td>
                  <td className="mb-nowrap mb-right">
                    <button type="button" className="mb-btn--text" onClick={() => setEditing(product)} aria-label={`Editează ${product.name}`}>
                      <Pencil className="mb-icon" aria-hidden />
                    </button>
                    <button type="button" className="mb-btn--text" onClick={() => remove(product)} aria-label={`Șterge ${product.name}`}>
                      <Trash2 className="mb-icon" aria-hidden />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}

function ProductForm(props: { product: Product | null; onCancel: () => void; onSaved: () => void }) {
  const { product, onCancel, onSaved } = props;
  const [name, setName] = useState(product?.name ?? '');
  const [nameEn, setNameEn] = useState(product?.nameEn ?? '');
  const [nameDe, setNameDe] = useState(product?.nameDe ?? '');
  const [description, setDescription] = useState(product?.description ?? '');
  const [category, setCategory] = useState<Category>(product?.category ?? 'soft-drinks');
  const [price, setPrice] = useState(product ? baniToInput(product.priceBani) : '');
  const [vatPercent, setVatPercent] = useState(product?.vatPercent ?? 21);
  const [stock, setStock] = useState(String(product?.stock ?? 0));
  const [threshold, setThreshold] = useState(String(product?.lowStockThreshold ?? 3));
  const [active, setActive] = useState(product?.active ?? true);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    const priceBani = parseLei(price);
    const stockNumber = Number(stock);
    const thresholdNumber = Number(threshold);
    if (!name.trim()) return setError('Numele este obligatoriu.');
    if (priceBani === null || priceBani === 0) return setError('Prețul nu este valid (ex. 12,50).');
    if (!Number.isInteger(stockNumber) || stockNumber < 0) return setError('Stocul trebuie să fie un număr întreg.');
    if (!Number.isInteger(thresholdNumber) || thresholdNumber < 0) return setError('Pragul trebuie să fie un număr întreg.');

    try {
      await saveProduct({
        id: product?.id ?? newId(),
        name: name.trim(),
        nameEn: nameEn.trim() || undefined,
        nameDe: nameDe.trim() || undefined,
        description: description.trim(),
        category,
        priceBani,
        vatPercent,
        stock: stockNumber,
        lowStockThreshold: thresholdNumber,
        active,
        imageUrl: product?.imageUrl,
      });
      onSaved();
    } catch (e) {
      setError(`Nu s-a salvat: ${errorText(e)}`);
    }
  }

  return (
    <form onSubmit={submit} className="mb-card mb-card--pad mb-stack">
      <h3 className="mb-h2">{product ? 'Editează produsul' : 'Produs nou'}</h3>
      <div className="mb-form-grid">
        <div>
          <label className="mb-label" htmlFor="mb-p-name">Nume</label>
          <input id="mb-p-name" className="mb-field" maxLength={120} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
        </div>
        <div>
          <label className="mb-label" htmlFor="mb-p-category">Categorie</label>
          <select id="mb-p-category" className="mb-field" value={category} onChange={(e) => setCategory(e.target.value as Category)}>
            {CATEGORIES.map((c) => (
              <option key={c.id} value={c.id}>{c.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="mb-label" htmlFor="mb-p-name-en">Nume în engleză (opțional)</label>
          <input id="mb-p-name-en" className="mb-field" maxLength={120} placeholder={name} value={nameEn} onChange={(e) => setNameEn(e.target.value)} />
        </div>
        <div>
          <label className="mb-label" htmlFor="mb-p-name-de">Nume în germană (opțional)</label>
          <input id="mb-p-name-de" className="mb-field" maxLength={120} placeholder={name} value={nameDe} onChange={(e) => setNameDe(e.target.value)} />
        </div>
        <div className="mb-span-2">
          <label className="mb-label" htmlFor="mb-p-description">Descriere</label>
          <input id="mb-p-description" className="mb-field" maxLength={300} value={description} onChange={(e) => setDescription(e.target.value)} />
        </div>
        <div className="mb-grid-2">
          <div>
            <label className="mb-label" htmlFor="mb-p-price">Preț cu TVA (lei)</label>
            <input id="mb-p-price" className="mb-field" inputMode="decimal" placeholder="12,50" value={price} onChange={(e) => setPrice(e.target.value)} />
          </div>
          <div>
            {/* Se aplică doar când firma e plătitoare de TVA (Raport → TVA). Cota o stabilește contabilul. */}
            <label className="mb-label" htmlFor="mb-p-vat">Cotă TVA</label>
            <select id="mb-p-vat" className="mb-field" value={vatPercent} onChange={(e) => setVatPercent(Number(e.target.value))}>
              {[21, 11, 0].map((v) => (
                <option key={v} value={v}>{v}%</option>
              ))}
            </select>
          </div>
        </div>
        <div className="mb-grid-2">
          <div>
            <label className="mb-label" htmlFor="mb-p-stock">Stoc</label>
            <input id="mb-p-stock" className="mb-field" inputMode="numeric" value={stock} onChange={(e) => setStock(e.target.value)} />
          </div>
          <div>
            <label className="mb-label" htmlFor="mb-p-threshold">Prag alertă</label>
            <input id="mb-p-threshold" className="mb-field" inputMode="numeric" value={threshold} onChange={(e) => setThreshold(e.target.value)} />
          </div>
        </div>
      </div>
      <label className="mb-check">
        <input type="checkbox" checked={active} onChange={(e) => setActive(e.target.checked)} />
        Vizibil pentru clienți
      </label>
      {error && <p role="alert" className="mb-low" style={{ fontSize: 14 }}>{error}</p>}
      <div className="mb-row">
        <button type="submit" className="mb-btn mb-btn--gold">Salvează</button>
        <button type="button" className="mb-btn mb-btn--ghost" onClick={onCancel}>Renunță</button>
      </div>
    </form>
  );
}
