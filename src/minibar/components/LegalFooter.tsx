import { COMPANY } from '../company';
import { PATHS } from '../config';
import { useI18n, type MessageKey } from '../i18n';
import CompanyValue from './CompanyValue';

// Paginile cerute de NETOPIA la validarea site-ului.
export const LEGAL_PAGES = [
  { key: 'termeni', path: PATHS.termeni },
  { key: 'confidentialitate', path: PATHS.confidentialitate },
  { key: 'ridicare', path: PATHS.ridicare },
  { key: 'anulare-retur', path: PATHS.anulareRetur },
  { key: 'contact', path: PATHS.contact },
] as const;

export type LegalPageKey = (typeof LEGAL_PAGES)[number]['key'];
export const legalLabelKey = (key: LegalPageKey) => `legal.${key}` as MessageKey;

export const telHref = (phone: string) => `tel:${phone.replace(/\s/g, '')}`;

// Subsolul: datele firmei, linkurile legale, ANPC și metodele de plată.
// `newTab`: pe pasul de plată linkurile se deschid în tab nou, ca să nu se piardă coșul.
export default function LegalFooter({ newTab = false }: { newTab?: boolean }) {
  const target = newTab ? { target: '_blank', rel: 'noopener' } : {};
  const { t } = useI18n();
  return (
    <footer className="mb-footer">
      <nav aria-label={t('footer.legal')}>
        <ul className="mb-footer-links">
          {LEGAL_PAGES.map((page) => (
            <li key={page.key}>
              <a href={page.path} {...target}>
                {t(legalLabelKey(page.key))}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      {/* Plăcuțe text, provizorii. La lansare: siglele oficiale (kitul NETOPIA, Visa, Mastercard). */}
      <div className="mb-chips" aria-label={t('footer.cards')}>
        <span className="mb-chip mb-chip--strong">VISA</span>
        <span className="mb-chip mb-chip--strong">Mastercard</span>
        <a className="mb-chip mb-chip--strong" href="https://netopia-payments.com" target="_blank" rel="noopener">
          {t('footer.payments')}
        </a>
      </div>

      {/* ANPC, soluționarea alternativă a litigiilor (SAL). Provizoriu ca text; la lansare: pictograma oficială.
          Platforma europeană SOL s-a închis în iulie 2025, deci nu mai apare. */}
      <div className="mb-chips">
        <a className="mb-chip" href="https://anpc.ro/ce-este-sal/" target="_blank" rel="noopener">
          {t('footer.anpc')}
        </a>
        <a className="mb-chip" href="https://anpc.ro" target="_blank" rel="noopener">
          anpc.ro
        </a>
      </div>

      <address>
        <CompanyValue field={COMPANY.legalName} /> · CUI <CompanyValue field={COMPANY.cui} /> · Nr. Reg. Com.{' '}
        <CompanyValue field={COMPANY.regCom} />
        <br />
        {t('footer.office')}: <CompanyValue field={COMPANY.registeredOffice} />
        <br />
        {COMPANY.brand.value}, {COMPANY.hotelAddress.value} · {t('footer.phone')}{' '}
        <a href={telHref(COMPANY.phone.value)}>{COMPANY.phone.value}</a> ·{' '}
        <a href={`mailto:${COMPANY.email.value}`}>{COMPANY.email.value}</a>
      </address>

      <p>{t('footer.prices')}</p>
    </footer>
  );
}
