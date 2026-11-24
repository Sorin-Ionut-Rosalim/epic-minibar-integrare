import { ArrowLeft, TriangleAlert } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { LEGAL_UPDATED } from '../../company';
import LegalFooter, { LEGAL_PAGES, type LegalPageKey } from '../../components/LegalFooter';
import { LOGO_URL, PATHS } from '../../config';

// Cadrul paginilor legale: antet, meniu între pagini, avertismentul de text model, subsol.
export default function LegalLayout({ page, title, children }: { page: LegalPageKey; title: string; children: ReactNode }) {
  useEffect(() => {
    // Pe telefon meniul nu încape: aduce fila paginii curente în zona vizibilă.
    document
      .querySelector('.mb-tabs [aria-current="page"]')
      ?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [page]);

  return (
    <div className="mb-root">
      <div className="mb-page mb-page--doc">
        <header className="mb-doc-head">
          <a className="mb-back" href={PATHS.home}>
            <ArrowLeft className="mb-icon" aria-hidden /> Înapoi la minibar
          </a>
          <img src={LOGO_URL} alt="Epic Boutique Sibiu" className="mb-logo mb-logo--sm" />
        </header>

        <nav aria-label="Pagini legale" className="mb-tabs">
          {LEGAL_PAGES.map((p) => (
            <a key={p.key} href={p.path} className="mb-tab" aria-current={p.key === page ? 'page' : undefined}>
              {p.label}
            </a>
          ))}
        </nav>

        <p className="mb-eyebrow">Minibar · Informații legale</p>
        <h1 className="mb-h1 mb-h1--xl" style={{ marginTop: 8 }}>
          {title}
        </h1>
        <p className="mb-small" style={{ marginTop: 4 }}>
          Ultima actualizare: {LEGAL_UPDATED}
        </p>

        {/* De scos după verificarea textelor de către jurist. */}
        <div role="note" className="mb-note mb-note--gold" style={{ marginTop: 20 }}>
          <TriangleAlert className="mb-icon" aria-hidden />
          <p>
            <strong>Text model.</strong> Se verifică de un jurist și de contabil înainte de lansare. Valorile marcate
            „mock” sunt de exemplu.
          </p>
        </div>

        <article className="mb-legal" style={{ marginTop: 32 }}>
          {children}
        </article>

        <LegalFooter />
      </div>
    </div>
  );
}
