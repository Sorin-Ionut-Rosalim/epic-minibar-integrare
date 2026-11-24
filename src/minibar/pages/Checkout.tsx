import { Lock, TriangleAlert } from 'lucide-react';
import { NETOPIA_SANDBOX, PATHS, ROOMS } from '../config';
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
          Comanda ta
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
            <span>Total</span>
            <span className="mb-gold mb-num">{formatLei(totalBani)}</span>
          </li>
        </ul>
      </section>

      <section aria-labelledby="mb-detalii" className="mb-stack">
        <h2 id="mb-detalii" className="mb-h2">
          Detalii
        </h2>
        <div>
          <label className="mb-label" htmlFor="mb-email">
            Email pentru confirmare și chitanță
          </label>
          <input
            id="mb-email"
            type="email"
            className="mb-field"
            placeholder="nume@exemplu.ro"
            autoComplete="email"
            required
            maxLength={200}
            value={form.email}
            onChange={(e) => onChange({ ...form, email: e.target.value })}
          />
        </div>
        <div>
          <label className="mb-label" htmlFor="mb-room">
            Camera ta (opțional)
          </label>
          <select
            id="mb-room"
            className="mb-field"
            value={form.room}
            onChange={(e) => onChange({ ...form, room: e.target.value })}
          >
            <option value="">Nu doresc să precizez</option>
            {ROOMS.map((room) => (
              <option key={room} value={room}>
                {room}
              </option>
            ))}
          </select>
        </div>
      </section>

      <section aria-labelledby="mb-plata" className="mb-stack">
        <h2 id="mb-plata" className="mb-h2">
          Plată cu cardul
        </h2>
        <div className="mb-note mb-note--plain">
          <Lock className="mb-icon" aria-hidden />
          <p>
            Plătești pe pagina securizată <strong>NETOPIA Payments</strong>, apoi revii automat aici. Datele cardului
            le introduci doar la NETOPIA; noi nu le vedem.
          </p>
        </div>
        {NETOPIA_SANDBOX && (
          <div role="alert" className="mb-note mb-note--gold">
            <TriangleAlert className="mb-icon" aria-hidden />
            <p>
              <strong>Mediu de test NETOPIA (sandbox).</strong> Nu se iau bani reali. Folosește cardurile de test
              NETOPIA, nu un card adevărat.
            </p>
          </div>
        )}

        {/* Bife obligatorii: formularul nu se trimite fără ele. */}
        <label className="mb-check">
          <input type="checkbox" required />
          <span>
            Am citit și accept{' '}
            <a className="mb-link" href={PATHS.termeni} target="_blank" rel="noopener">
              Termenii și condițiile
            </a>{' '}
            și{' '}
            <a className="mb-link" href={PATHS.confidentialitate} target="_blank" rel="noopener">
              Politica de confidențialitate
            </a>
            .
          </span>
        </label>
        {hasAlcohol && (
          <label className="mb-check">
            <input type="checkbox" required />
            <span>Confirm că am împlinit 18 ani (comanda conține băuturi alcoolice).</span>
          </label>
        )}

        {error && (
          <p role="alert" className="mb-note mb-note--error">
            {error}
          </p>
        )}
        <p className="mb-small">Plata se face doar cu cardul. Tichetele de vacanță nu se pot folosi la minibar.</p>
      </section>
    </form>
  );
}
