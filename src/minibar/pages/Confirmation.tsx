import { Check } from 'lucide-react';
import { COMPANY } from '../company';
import { telHref } from '../components/LegalFooter';
import { PATHS } from '../config';
import { LOCALE, roomLabel, useI18n } from '../i18n';
import { formatDateTime, formatLei } from '../lib/format';
import { orderVatBani } from '../lib/vat';
import type { Order } from '../types';

export default function Confirmation({ order }: { order: Order }) {
  const vatBani = orderVatBani(order);
  const { lang, t } = useI18n();
  return (
    <div className="mb-stack-lg mb-center">
      <div className="mb-badge-circle">
        <Check aria-hidden />
      </div>
      <div>
        <p className="mb-eyebrow">{t('confirm.eyebrow')}</p>
        <h1 className="mb-h1 mb-h1--xl" style={{ marginTop: 8 }}>
          {t('confirm.title')}
        </h1>
        <p className="mb-lead" style={{ marginTop: 12 }}>
          {t('confirm.thanks')}
        </p>
      </div>

      <div className="mb-card" style={{ textAlign: 'left' }}>
        <dl className="mb-dl">
          <dt>{t('confirm.number')}</dt>
          <dd className="mb-gold mb-strong mb-num">{order.number}</dd>
          <dt>{t('confirm.date')}</dt>
          <dd className="mb-num">{formatDateTime(order.createdAt, LOCALE[lang])}</dd>
          {order.room && (
            <>
              <dt>{t('confirm.room')}</dt>
              <dd>{roomLabel(order.room, t)}</dd>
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
            <span>{t('confirm.totalPaid')}</span>
            <span className="mb-gold mb-num">{formatLei(order.totalBani)}</span>
          </li>
          {vatBani > 0 && (
            <li className="mb-small">
              <span>{t('confirm.vat')}</span>
              <span className="mb-num">{formatLei(vatBani)}</span>
            </li>
          )}
        </ul>
      </div>

      <p className="mb-small">
        {t('confirm.problem1')}{' '}
        <a className="mb-link" href={telHref(COMPANY.phone.value)}>
          {COMPANY.phone.value}
        </a>{' '}
        {t('confirm.problem2')}
      </p>

      <a className="mb-btn mb-btn--ghost" href={PATHS.home}>
        {t('confirm.newOrder')}
      </a>
    </div>
  );
}
