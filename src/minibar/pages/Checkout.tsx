import { Lock, TriangleAlert } from 'lucide-react';
import { NETOPIA_SANDBOX, PATHS, ROOMS } from '../config';
import { roomLabel, useI18n } from '../i18n';
import { formatLei } from '../lib/format';
import type { OrderLine } from '../types';

export interface CheckoutForm {
  room: string;
  email: string;
}

interface Props {
  formId: string;
  lines: OrderLine[];
  hasAlcohol: boolean;
  totalBani: number;
  form: CheckoutForm;
  error: string | null;
  onChange: (form: CheckoutForm) => void;
  onSubmit: () => void;
}

// Pasul de plată: sumarul, emailul (obligatoriu), camera (opțional) și bifele. Cardul se introduce la NETOPIA.
export default function Checkout({ formId, lines, hasAlcohol, totalBani, form, error, onChange, onSubmit }: Props) {
  const { t } = useI18n();
  return (
    <form
      id={formId}
      className="mb-stack-lg"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit();
      }}
    >
      <section aria-labelledby="mb-sumar">
        <h2 id="mb-sumar" className="mb-h2" style={{ marginBottom: 12 }}>
          {t('checkout.yourOrder')}
        </h2>
        <ul className="mb-card mb-lines">
          {lines.map((line) => (
            <li key={line.productId}>
              <span>
                <span className="mb-muted mb-num">{line.quantity} × </span>
                {line.name}
              </span>
              <span className="mb-num">{formatLei(line.unitPriceBani * line.quantity)}</span>
            </li>
          ))}
          <li className="mb-total">
            <span>{t('checkout.total')}</span>
            <span className="mb-gold mb-num">{formatLei(totalBani)}</span>
          </li>
        </ul>
      </section>

      <section aria-labelledby="mb-detalii" className="mb-stack">
        <h2 id="mb-detalii" className="mb-h2">
          {t('checkout.details')}
        </h2>
        <div>
          <label className="mb-label" htmlFor="mb-email">
            {t('checkout.email')}
          </label>
          <input
            id="mb-email"
            type="email"
            className="mb-field"
            placeholder={t('checkout.emailPlaceholder')}
            autoComplete="email"
            required
            maxLength={200}
            value={form.email}
            onChange={(e) => onChange({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-label" htmlFor="mb-room">
            {t('checkout.room')}
          </label>
          <select
            id="mb-room"
            className="mb-field"
            value={form.room}
            onChange={(e) => onChange({ ...form, room: e.target.value })}
          >
            <option value="">{t('checkout.noRoom')}</option>
            {ROOMS.map((room) => (
              <option key={room} value={room}>
                {roomLabel(room, t)}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section aria-labelledby="mb-plata" className="mb-stack">
        <h2 id="mb-plata" className="mb-h2">
          {t('checkout.payByCard')}
        </h2>
        <div className="mb-note mb-note--plain">
          <Lock className="mb-icon" aria-hidden />
          <p>{t('checkout.netopia')}</p>
        </div>
        {NETOPIA_SANDBOX && (
          <div role="alert" className="mb-note mb-note--gold">
            <TriangleAlert className="mb-icon" aria-hidden />
            <p>
              <strong>{t('checkout.sandboxTitle')}</strong> {t('checkout.sandbox')}
            </p>
          </div>
        )}

        {/* Bife obligatorii: formularul nu se trimite fără ele. */}
        <label className="mb-check">
          <input type="checkbox" required />
          <span>
            {t('checkout.accept1')}{' '}
            <a className="mb-link" href={PATHS.termeni} target="_blank" rel="noopener">
              {t('checkout.acceptTerms')}
            </a>{' '}
            {t('checkout.acceptAnd')}{' '}
            <a className="mb-link" href={PATHS.confidentialitate} target="_blank" rel="noopener">
              {t('checkout.acceptPrivacy')}
            </a>
            .
          </span>
        </label>
        {hasAlcohol && (
          <label className="mb-check">
            <input type="checkbox" required />
            <span>{t('checkout.adult')}</span>
          </label>
        )}

        {error && (
          <p role="alert" className="mb-note mb-note--error">
            {error}
          </p>
        )}
        <p className="mb-small">{t('checkout.cardOnly')}</p>
      </section>
    </form>
  );
}
