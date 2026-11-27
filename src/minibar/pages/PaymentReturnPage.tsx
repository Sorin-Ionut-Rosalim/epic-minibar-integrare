import { CircleX, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { MinibarError, orderStatus } from '../api';
import { COMPANY } from '../company';
import LanguageSwitcher from '../components/LanguageSwitcher';
import LegalFooter, { telHref } from '../components/LegalFooter';
import { LOGO_URL, PATHS } from '../config';
import { useI18n } from '../i18n';
import type { Order } from '../types';
import Confirmation from './Confirmation';

// /minibar/plata?comanda=…&cheie=… — aici trimite NETOPIA clientul după plată.
// Plata e confirmată de notificarea semnată primită de server, de obicei în câteva secunde;
// pagina întreabă serverul până o vede.

type State = { kind: 'verific' } | { kind: 'platita'; order: Order } | { kind: 'esuata' } | { kind: 'nu-exista' };

const FAST_POLL_MS = 2000;
const SLOW_POLL_MS = 5000;
const FAST_PHASE_MS = 60_000;
const GIVE_UP_MS = 10 * 60_000;

export default function PaymentReturnPage() {
  const [state, setState] = useState<State>({ kind: 'verific' });
  const [slow, setSlow] = useState(false);
  const { t } = useI18n();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderId = params.get('comanda') ?? '';
    const accessToken = params.get('cheie') ?? '';
    if (!orderId || !accessToken) {
      setState({ kind: 'nu-exista' });
      return;
    }
    let stopped = false;
    let timer: ReturnType<typeof setTimeout>;
    const startedAt = Date.now();

    async function poll() {
      try {
        const result = await orderStatus(orderId, accessToken);
        if (stopped) return;
        if (result.state === 'platita') return setState({ kind: 'platita', order: result.order });
        if (result.state === 'esuata') return setState({ kind: 'esuata' });
      } catch (error) {
        if (stopped) return;
        if (error instanceof MinibarError && error.code === 'COMANDA_NEGASITA') return setState({ kind: 'nu-exista' });
        // altă eroare (ex. internet): mai încercăm
      }
      const elapsed = Date.now() - startedAt;
      if (elapsed > GIVE_UP_MS) return;
      setSlow(elapsed > FAST_PHASE_MS);
      timer = setTimeout(poll, elapsed > FAST_PHASE_MS ? SLOW_POLL_MS : FAST_POLL_MS);
    }

    poll();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
  }, []);

  const phoneLink = (
    <a className="mb-link" href={telHref(COMPANY.phone.value)}>
      {COMPANY.phone.value}
    </a>
  );

  return (
    <div className="mb-root">
      <div className="mb-page">
        <LanguageSwitcher />
        <header style={{ marginBottom: 32 }}>
          <img src={LOGO_URL} alt="Epic Boutique Sibiu" className="mb-logo" />
        </header>

        {state.kind === 'verific' && (
          <div className="mb-stack mb-center" style={{ padding: '40px 0' }} role="status" aria-live="polite">
            <LoaderCircle className="mb-state-icon mb-spin" aria-hidden />
            <h1 className="mb-h1">{t('return.checking')}</h1>
            <p className="mb-lead">{t('return.wait')}</p>
            {slow && (
              <>
                <p className="mb-lead">
                  {t('return.slow1')} {phoneLink}.
                </p>
                <p className="mb-lead">{t('return.slow2')}</p>
                <a className="mb-btn mb-btn--ghost" href={PATHS.home}>
                  {t('return.back')}
                </a>
              </>
            )}
          </div>
        )}

        {state.kind === 'platita' && <Confirmation order={state.order} />}

        {state.kind === 'esuata' && (
          <div className="mb-stack mb-center" style={{ padding: '24px 0' }}>
            <CircleX className="mb-state-icon mb-state-icon--error" aria-hidden />
            <h1 className="mb-h1">{t('return.failedTitle')}</h1>
            <p className="mb-lead">{t('return.failed')}</p>
            <p className="mb-lead">{t('return.failedNoTake')}</p>
            <a className="mb-btn mb-btn--gold" href={PATHS.home}>
              {t('return.back')}
            </a>
          </div>
        )}

        {state.kind === 'nu-exista' && (
          <div className="mb-stack mb-center" style={{ padding: '24px 0' }}>
            <h1 className="mb-h1">{t('return.notFoundTitle')}</h1>
            <p className="mb-lead">
              {t('return.notFound')} {phoneLink}.
            </p>
            <a className="mb-btn mb-btn--gold" href={PATHS.home}>
              {t('return.back')}
            </a>
          </div>
        )}

        <LegalFooter />
      </div>
    </div>
  );
}
