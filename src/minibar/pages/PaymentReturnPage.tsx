import { CircleX, LoaderCircle } from 'lucide-react';
import { useEffect, useState } from 'react';
import { orderStatus } from '../api';
import { COMPANY } from '../company';
import LegalFooter, { telHref } from '../components/LegalFooter';
import { LOGO_URL, PATHS } from '../config';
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
        if (error instanceof Error && error.message === 'Comanda nu a fost găsită.') return setState({ kind: 'nu-exista' });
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
        <header style={{ marginBottom: 32 }}>
          <img src={LOGO_URL} alt="Epic Boutique Sibiu" className="mb-logo" />
        </header>

        {state.kind === 'verific' && (
          <div className="mb-stack mb-center" style={{ padding: '40px 0' }} role="status" aria-live="polite">
            <LoaderCircle className="mb-state-icon mb-spin" aria-hidden />
            <h1 className="mb-h1">Se confirmă plata…</h1>
            <p className="mb-lead">Nu închide pagina. De obicei durează doar câteva secunde.</p>
            {slow && (
              <>
                <p className="mb-lead">
                  Confirmarea durează mai mult decât de obicei. Dacă banii ți-au fost luați și pagina nu se schimbă,
                  sună-ne la {phoneLink}.
                </p>
                <p className="mb-lead">
                  Dacă ai renunțat la plată, nu ți s-a luat niciun ban; comanda se anulează automat în cel mult 10
                  minute.
                </p>
                <a className="mb-btn mb-btn--ghost" href={PATHS.home}>
                  Înapoi la minibar
                </a>
              </>
            )}
          </div>
        )}

        {state.kind === 'platita' && <Confirmation order={state.order} />}

        {state.kind === 'esuata' && (
          <div className="mb-stack mb-center" style={{ padding: '24px 0' }}>
            <CircleX className="mb-state-icon mb-state-icon--error" aria-hidden />
            <h1 className="mb-h1">Plata nu a reușit</h1>
            <p className="mb-lead">Nu ți s-a luat niciun ban; poți încerca din nou.</p>
            <p className="mb-lead">Nu lua produse din minibar pentru această comandă.</p>
            <a className="mb-btn mb-btn--gold" href={PATHS.home}>
              Înapoi la minibar
            </a>
          </div>
        )}

        {state.kind === 'nu-exista' && (
          <div className="mb-stack mb-center" style={{ padding: '24px 0' }}>
            <h1 className="mb-h1">Comanda nu a fost găsită</h1>
            <p className="mb-lead">Dacă ai plătit și ai ajuns aici, sună-ne la {phoneLink}.</p>
            <a className="mb-btn mb-btn--gold" href={PATHS.home}>
              Înapoi la minibar
            </a>
          </div>
        )}

        <LegalFooter />
      </div>
    </div>
  );
}
