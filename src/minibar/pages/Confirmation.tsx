import { Check } from 'lucide-react';
import { COMPANY } from '../company';
import { telHref } from '../components/LegalFooter';
import { PATHS } from '../config';
import { formatDateTime, formatLei } from '../lib/format';
import { orderVatBani } from '../lib/vat';
import type { Order } from '../types';

export default function Confirmation({ order }: { order: Order }) {
  const vatBani = orderVatBani(order);
  return (
    <div className="mb-stack-lg mb-center">
      <div className="mb-badge-circle">
        <Check aria-hidden />
      </div>
      <div>
        <p className="mb-eyebrow">Plată confirmată</p>
        <h1 className="mb-h1 mb-h1--xl" style={{ marginTop: 8 }}>
          Poți lua produsele din minibar
        </h1>
        <p className="mb-lead" style={{ marginTop: 12 }}>
          Îți mulțumim! Savurează-le în tihnă.
        </p>
      </div>

      <div className="mb-card" style={{ textAlign: 'left' }}>
        <dl className="mb-dl">
          <dt>Număr comandă</dt>
          <dd className="mb-gold mb-strong mb-num">{order.number}</dd>
          <dt>Data și ora</dt>
          <dd className="mb-num">{formatDateTime(order.createdAt)}</dd>
          {order.room && (
            <>
              <dt>Cameră</dt>
              <dd>{order.room}</dd>
            </>
          )}
        </dl>
        <ul className="mb-lines">
          {order.lines.map((line) => (
            <li key={line.productId}>
              <span>
                <span className="mb-muted mb-num">{line.quantity} × </span>
                {line.name}
              </span>
              <span className="mb-num">{formatLei(line.unitPriceBani * line.quantity)}</span>
            </li>
          ))}
          <li className="mb-total">
            <span>Total plătit</span>
            <span className="mb-gold mb-num">{formatLei(order.totalBani)}</span>
          </li>
          {vatBani > 0 && (
            <li className="mb-small">
              <span>din care TVA</span>
              <span className="mb-num">{formatLei(vatBani)}</span>
            </li>
          )}
        </ul>
      </div>

      <p className="mb-small">
        Lipsește un produs sau e deteriorat? Sună-ne la{' '}
        <a className="mb-link" href={telHref(COMPANY.phone.value)}>
          {COMPANY.phone.value}
        </a>{' '}
        și spune numărul comenzii.
      </p>

      <a className="mb-btn mb-btn--ghost" href={PATHS.home}>
        Comandă nouă
      </a>
    </div>
  );
}
