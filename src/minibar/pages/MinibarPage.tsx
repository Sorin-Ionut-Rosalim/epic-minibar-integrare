import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { listProducts, startPayment } from '../api';
import LegalFooter from '../components/LegalFooter';
import { LOGO_URL, MINIBAR_BASE } from '../config';
import { formatLei } from '../lib/format';
import { ALCOHOL_CATEGORIES, type Cart, type OrderLine, type Product } from '../types';
import Checkout, { type CheckoutForm } from './Checkout';
import ProductList from './ProductList';

// /minibar — pagina oaspetelui: produse → plată (pe pagina NETOPIA) → /minibar/plata (PaymentReturnPage).

const FORM_ID = 'mb-checkout-form';

// Clientul e trimis doar pe o pagină HTTPS (sau localhost, pentru simulatorul local). Serverul verifică și el.
function isSafePaymentUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || (url.protocol === 'http:' && url.hostname === 'localhost');
  } catch {
    return false;
  }
}

function cartToLines(cart: Cart, products: Product[]): OrderLine[] {
  return products
    .filter((p) => (cart[p.id] ?? 0) > 0)
    .map((p) => ({ productId: p.id, name: p.name, unitPriceBani: p.priceBani, quantity: cart[p.id] }));
}

export default function MinibarPage() {
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [cart, setCart] = useState<Cart>({});
  const [step, setStep] = useState<'produse' | 'plata'>('produse');
  const [form, setForm] = useState<CheckoutForm>({ room: '', email: '' });
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function reloadProducts() {
    try {
      setProducts(await listProducts());
      setLoadError(false);
    } catch {
      setLoadError(true);
    }
  }

  useEffect(() => {
    reloadProducts();
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [step]);

  const lines = cartToLines(cart, products ?? []);
  const totalBani = lines.reduce((sum, l) => sum + l.unitPriceBani * l.quantity, 0);
  const itemCount = lines.reduce((sum, l) => sum + l.quantity, 0);
  const hasAlcohol = (products ?? []).some((p) => (cart[p.id] ?? 0) > 0 && ALCOHOL_CATEGORIES.includes(p.category));

  async function pay() {
    setPaying(true);
    setError(null);
    try {
      const { paymentUrl } = await startPayment({
        items: lines.map((l) => ({ productId: l.productId, quantity: l.quantity })),
        room: form.room || null,
        email: form.email.trim(),
        returnUrl: `${window.location.origin}${MINIBAR_BASE}`,
      });
      if (!isSafePaymentUrl(paymentUrl)) throw new Error('Plata nu a putut fi pornită.');
      window.location.assign(paymentUrl); // butonul rămâne pe „Te trimitem la plată…”
    } catch (e) {
      setPaying(false);
      setError(e instanceof Error ? e.message : 'A apărut o eroare.');
      reloadProducts(); // stocul se poate să se fi schimbat între timp
    }
  }

  return (
    <div className="mb-root">
      <div className="mb-page">
        <header className="mb-center" style={{ marginBottom: 32 }}>
          <img src={LOGO_URL} alt="Epic Boutique Sibiu" className="mb-logo" />
          {step === 'produse' && (
            <>
              <p className="mb-eyebrow" style={{ marginTop: 20 }}>
                Minibar · Self-service
              </p>
              <h1 className="mb-h1" style={{ marginTop: 8 }}>
                Un mic răsfăț, la orice oră
              </h1>
              <p className="mb-lead" style={{ marginTop: 12 }}>
                Alege ce îți face poftă, plătește cu cardul și ia produsele direct din minibar.
              </p>
            </>
          )}
        </header>

        {step === 'produse' ? (
          <>
            {loadError ? (
              <p role="alert" className="mb-note mb-note--error">
                Produsele nu s-au putut încărca. Reîncarcă pagina.
              </p>
            ) : products === null ? (
              <p className="mb-center mb-small">Se încarcă produsele…</p>
            ) : (
              <ProductList
                products={products}
                cart={cart}
                onChange={(id, q) => setCart((c) => ({ ...c, [id]: Math.max(0, q) }))}
              />
            )}
            <p className="mb-center mb-small" style={{ marginTop: 32 }}>
              Prețuri în lei, cu TVA inclus. Băuturile alcoolice se vând exclusiv persoanelor peste 18 ani.
            </p>
          </>
        ) : (
          <>
            <button
              type="button"
              className="mb-back"
              style={{ marginBottom: 20 }}
              onClick={() => {
                setStep('produse');
                setError(null);
              }}
            >
              <ArrowLeft className="mb-icon" aria-hidden /> Înapoi la produse
            </button>
            <Checkout
              formId={FORM_ID}
              lines={lines}
              hasAlcohol={hasAlcohol}
              totalBani={totalBani}
              form={form}
              error={error}
              onChange={setForm}
              onSubmit={pay}
            />
          </>
        )}

        <LegalFooter newTab={step === 'plata'} />
      </div>

      {/* Coșul, mereu vizibil jos. */}
      <div className="mb-cartbar">
        <div className="mb-cartbar-inner">
          <div className="mb-row">
            <ShoppingBag className="mb-icon mb-icon--lg mb-gold" aria-hidden />
            <div style={{ lineHeight: 1.25 }}>
              <p className="mb-small">
                {itemCount === 0 ? 'Coșul e gol' : itemCount === 1 ? '1 produs' : `${itemCount} produse`}
              </p>
              <p className="mb-cart-total">{formatLei(totalBani)}</p>
            </div>
          </div>
          {/* key diferit: altfel React refolosește butonul, iar clicul pe „Spre plată” trimite deja formularul. */}
          {step === 'produse' ? (
            <button key="spre-plata" type="button" className="mb-btn mb-btn--gold" disabled={itemCount === 0} onClick={() => setStep('plata')}>
              Spre plată
            </button>
          ) : (
            <button key="plateste" type="submit" form={FORM_ID} className="mb-btn mb-btn--gold" disabled={paying || itemCount === 0}>
              {paying ? 'Te trimitem la plată…' : 'Plătește'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
