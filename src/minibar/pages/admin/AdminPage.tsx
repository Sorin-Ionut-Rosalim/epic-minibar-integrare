import { LogOut } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { adminAuth, getSettings, listOrders, listProducts } from '../../api';
import { LOGO_URL } from '../../config';
import type { Order, Product, Settings } from '../../types';
import OrdersTab from './OrdersTab';
import ProductsTab from './ProductsTab';
import ReportTab from './ReportTab';

// /minibar/admin — comenzi, stoc și produse, raport. Intră un cont Supabase (email și parolă) care e trecut
// și în tabela minibar_admins; altfel regulile din baza de date nu-i arată nimic.

type Tab = 'comenzi' | 'produse' | 'raport';
const TABS: { id: Tab; label: string }[] = [
  { id: 'comenzi', label: 'Comenzi' },
  { id: 'produse', label: 'Stoc & produse' },
  { id: 'raport', label: 'Raport' },
];

interface AdminData {
  products: Product[];
  orders: Order[];
  settings: Settings;
}

type Access = 'verific' | 'iesit' | 'fara-drept' | 'admin';

export default function AdminPage() {
  const [access, setAccess] = useState<Access>('verific');
  const [tab, setTab] = useState<Tab>('comenzi');
  const [data, setData] = useState<AdminData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  async function checkAccess() {
    if (!(await adminAuth.currentEmail())) return setAccess('iesit');
    setAccess((await adminAuth.isAdmin()) ? 'admin' : 'fara-drept');
  }

  useEffect(() => {
    checkAccess();
  }, []);

  async function reload() {
    try {
      const [products, orders, settings] = await Promise.all([listProducts(), listOrders(), getSettings()]);
      setData({ products, orders, settings });
      setLoadError(null);
    } catch (error) {
      setLoadError(error instanceof Error ? error.message : String(error));
    }
  }

  useEffect(() => {
    if (access === 'admin') reload();
  }, [access]);

  async function logout() {
    await adminAuth.signOut();
    setData(null);
    setAccess('iesit');
  }

  if (access === 'verific') {
    return (
      <div className="mb-root">
        <p className="mb-page mb-center mb-small">Se verifică…</p>
      </div>
    );
  }
  if (access !== 'admin') {
    return <LoginForm noRights={access === 'fara-drept'} onLogout={logout} onSuccess={checkAccess} />;
  }

  const lowStock = data?.products.filter((p) => p.active && p.stock <= p.lowStockThreshold) ?? [];

  return (
    <div className="mb-root">
      <div className="mb-page mb-page--wide">
        <header className="mb-admin-head">
          <div className="mb-row" style={{ gap: 16 }}>
            <img src={LOGO_URL} alt="Epic Boutique Sibiu" className="mb-logo mb-logo--sm" />
            <div>
              <p className="mb-eyebrow">Administrare</p>
              <h1 className="mb-h1">Minibar</h1>
            </div>
          </div>
          <button type="button" className="mb-btn mb-btn--ghost" onClick={logout}>
            <LogOut className="mb-icon" aria-hidden /> Ieșire
          </button>
        </header>

        <nav className="mb-tabs" aria-label="Secțiuni admin">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              className="mb-tab"
              onClick={() => setTab(t.id)}
              aria-current={tab === t.id ? 'page' : undefined}
            >
              {t.label}
              {t.id === 'produse' && lowStock.length > 0 && <span className="mb-count">{lowStock.length}</span>}
            </button>
          ))}
        </nav>

        {loadError && (
          <p role="alert" className="mb-note mb-note--error" style={{ marginBottom: 16 }}>
            Datele nu s-au putut încărca: {loadError}
          </p>
        )}

        {data === null ? (
          !loadError && <p className="mb-small">Se încarcă…</p>
        ) : (
          <>
            {tab === 'comenzi' && <OrdersTab orders={data.orders} onChanged={reload} />}
            {tab === 'produse' && <ProductsTab products={data.products} lowStock={lowStock} onChanged={reload} />}
            {tab === 'raport' && <ReportTab orders={data.orders} settings={data.settings} onChanged={reload} />}
          </>
        )}
      </div>
    </div>
  );
}

function LoginForm(props: { noRights: boolean; onSuccess: () => void; onLogout: () => void }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    const problem = await adminAuth.signIn(email.trim(), password);
    setBusy(false);
    if (problem) return setError(problem);
    props.onSuccess();
  }

  return (
    <div className="mb-root">
      <div className="mb-page" style={{ maxWidth: '24rem', paddingTop: '18vh' }}>
        <img src={LOGO_URL} alt="Epic Boutique Sibiu" className="mb-logo" />
        <p className="mb-eyebrow mb-center" style={{ marginTop: 24 }}>
          Administrare minibar
        </p>

        {props.noRights ? (
          <div className="mb-card mb-card--pad mb-stack" style={{ marginTop: 20 }}>
            <p>Contul tău nu are drept de administrare a minibarului. Cere să fie adăugat în tabela minibar_admins.</p>
            <button type="button" className="mb-btn mb-btn--ghost mb-btn--block" onClick={props.onLogout}>
              Ieși din cont
            </button>
          </div>
        ) : (
          <form onSubmit={submit} className="mb-card mb-card--pad mb-stack" style={{ marginTop: 20 }}>
            <div>
              <label className="mb-label" htmlFor="mb-admin-email">
                Email
              </label>
              <input
                id="mb-admin-email"
                type="email"
                className="mb-field"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError(null);
                }}
              />
            </div>
            <div>
              <label className="mb-label" htmlFor="mb-admin-password">
                Parolă
              </label>
              <input
                id="mb-admin-password"
                type="password"
                className="mb-field"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
              />
            </div>
            {error && (
              <p role="alert" className="mb-low" style={{ fontSize: 14 }}>
                {error}
              </p>
            )}
            <button type="submit" className="mb-btn mb-btn--gold mb-btn--block" disabled={busy}>
              {busy ? 'Se verifică…' : 'Intră'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
