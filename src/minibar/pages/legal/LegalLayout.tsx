import { ArrowLeft, TriangleAlert } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { LEGAL_UPDATED } from '../../company';
import LanguageSwitcher from '../../components/LanguageSwitcher';
import LegalFooter, { LEGAL_PAGES, legalLabelKey, type LegalPageKey } from '../../components/LegalFooter';
import { LOGO_URL, PATHS } from '../../config';
import { useI18n } from '../../i18n';

// Cadrul paginilor legale: antet, meniu între pagini, avertismentul de text model, subsol.
export default function LegalLayout({ page, title, children }: { page: LegalPageKey; title: string; children: ReactNode }) {
  const { lang, t } = useI18n();
  useEffect(() => {
    // Pe telefon meniul nu încape: aduce fila paginii curente în zona vizibilă.
    document
      .querySelector('.mb-tabs [aria-current="page"]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [page]);

  return (
    <div className="mb-root">
      <div className="mb-page mb-page--doc">
        <LanguageSwitcher />
        <header className="mb-doc-head">
          <a className="mb-back" href={PATHS.home}>
            <ArrowLeft className="mb-icon" aria-hidden /> {t('legal.back')}
          </a>
          <img src={LOGO_URL} alt="Epic Boutique Sibiu" className="mb-logo mb-logo--sm" />
        </header>

        <nav aria-label={t('legal.nav')} className="mb-tabs">
          {LEGAL_PAGES.map((p) => (
            <a key={p.key} href={p.path} className="mb-tab" aria-current={p.key === page ? 'page' : undefined}>
              {t(legalLabelKey(p.key))}
            </a>
          ))}
        </nav>

        <p className="mb-eyebrow">{t('legal.eyebrow')}</p>
        <h1 className="mb-h1 mb-h1--xl" style={{ marginTop: 8 }}>
          {title}
        </h1>
        <p className="mb-small" style={{ marginTop: 4 }}>
          {t('legal.updated')}: {LEGAL_UPDATED[lang]}
        </p>

        {/* De scos după verificarea textelor de către jurist. */}
        <div role="note" className="mb-note mb-note--gold" style={{ marginTop: 20 }}>
          <TriangleAlert className="mb-icon" aria-hidden />
          <p>
            <strong>{t('legal.modelTitle')}</strong> {t('legal.model')}
          </p>
        </div>

        {lang !== 'ro' && (
          <p className="mb-small" style={{ marginTop: 12 }}>
            {t('legal.prevails')}
          </p>
        )}

        <article className="mb-legal" style={{ marginTop: 32 }}>
          {children}
        </article>

        <LegalFooter />
      </div>
    </div>
  );
}
