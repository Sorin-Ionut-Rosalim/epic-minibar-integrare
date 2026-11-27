import { ArrowLeft, ShoppingBag } from 'lucide-react';
import { useEffect, useState } from 'react';
import { listProducts, startPayment } from '../api';
import LanguageSwitcher from '../components/LanguageSwitcher';
import LegalFooter from '../components/LegalFooter';
import { LOGO_URL, MINIBAR_BASE } from '../config';
import { errorMessage, productName, useI18n, type Lang } from '../i18n';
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

// `name` e numele în limba paginii, doar pentru afișare; serverul ia numele și prețul din baza de date.
function cartToLines(cart: Cart, products: Product[], lang: Lang): OrderLine[] {
  return products
    .filter((p) => (cart[p.id] ?? 0) > 0)
    .map((p) => ({ productId: p.id, name: productName(p, lang), unitPriceBani: p.priceBani, quantity: cart[p.id] }));
}

export default function MinibarPage() {
  const { lang, t } = useI18n();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [loadError, setLoadError] = useState(false);
  const [cart, setCart] = useState<Cart>({});
  const [step, setStep] = useState<'produse' | 'plata'>('produse');
  const [form, setForm] = useState<CheckoutForm>({ room: '', email: '' });
  const [paying, setPaying] = useState(false);
  const [error, setError] = useState<unknown>(null);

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

  const lines = cartToLines(cart, products ?? [], lang);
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
        lang,
      });
      if (!isSafePaymentUrl(paymentUrl)) throw new Error(t('err.PLATA_NEPORNITA'));
      window.location.assign(paymentUrl); // butonul rămâne pe „Te trimitem la plată…”
    } catch (e) {
      setPaying(false);
      setError(e);
      reloadProducts(); // stocul se poate să se fi schimbat între timp
    }
  }

  return (
    <div className="mb-root">
      <div className="mb-page">
        <LanguageSwitcher />
        <header className="mb-center" style={{ marginBottom: 32 }}>
          <img src={LOGO_URL} alt="Epic Boutique Sibiu" className="mb-logo" />
          {step === 'produse' && (
            <>
              <p className="mb-eyebrow" style={{ marginTop: 20 }}>
                {t('home.eyebrow')}
              </p>
              <h1 className="mb-h1" style={{ marginTop: 8 }}>
                {t('home.title')}
              </h1>
              <p className="mb-lead" style={{ marginTop: 12 }}>
                {t('home.lead')}
              </p>
            </>
          )}
        </header>

        {step === 'produse' ? (
          <>
            {loadError ? (
              <p role="alert" className="mb-note mb-note--error">
                {t('home.loadError')}
              </p>
            ) : products === null ? (
              <p className="mb-center mb-small">{t('home.loading')}</p>
            ) : (
              <ProductList
                products={products}
                cart={cart}
                onChange={(id, q) => setCart((c) => ({ ...c, [id]: Math.max(0, q) }))}
              />
            )}
            <p className="mb-center mb-small" style={{ marginTop: 32 }}>
              {t('home.note')}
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
              <ArrowLeft className="mb-icon" aria-hidden /> {t('checkout.back')}
            </button>
            <Checkout
              formId={FORM_ID}
              lines={lines}
              hasAlcohol={hasAlcohol}
              totalBani={totalBani}
              form={form}
              error={error === null ? null : errorMessage(error, t)}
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
                {itemCount === 0 ? t('cart.empty') : itemCount === 1 ? t('cart.one') : t('cart.many', { n: itemCount })}
              </p>
              <p className="mb-cart-total">{formatLei(totalBani)}</p>
            </div>
          </div>
          {/* key diferit: altfel React refolosește butonul, iar clicul pe „Spre plată” trimite deja formularul. */}
          {step === 'produse' ? (
            <button key="spre-plata" type="button" className="mb-btn mb-btn--gold" disabled={itemCount === 0} onClick={() => setStep('plata')}>
              {t('cart.toPayment')}
            </button>
          ) : (
            <button key="plateste" type="submit" form={FORM_ID} className="mb-btn mb-btn--gold" disabled={paying || itemCount === 0}>
              {paying ? t('cart.redirecting') : t('cart.pay')}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
