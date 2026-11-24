import { Printer } from 'lucide-react';
import { QRCodeSVG } from 'qrcode.react';
import { useEffect, useState } from 'react';
import { LOGO_URL, MINIBAR_BASE } from '../config';

// /minibar/qr — afișul de printat și lipit pe minibar. Codul QR duce la pagina minibarului.
export default function QrPage() {
  const [url, setUrl] = useState('');

  // Adresa se ia din browser (pe server, la randare, nu există window).
  useEffect(() => {
    setUrl(`${window.location.origin}${MINIBAR_BASE}`);
  }, []);

  return (
    <div className="mb-root">
      <div className="mb-page" style={{ maxWidth: '28rem', paddingBottom: 32 }}>
        <div className="mb-no-print mb-card mb-card--pad mb-stack" style={{ marginBottom: 24 }}>
          <label className="mb-label" htmlFor="mb-qr-url">
            Adresa din codul QR
          </label>
          <input id="mb-qr-url" className="mb-field" value={url} onChange={(e) => setUrl(e.target.value)} />
          <button type="button" className="mb-btn mb-btn--gold mb-btn--block" onClick={() => window.print()}>
            <Printer className="mb-icon" aria-hidden /> Printează
          </button>
        </div>

        <div className="mb-poster">
          <img src={LOGO_URL} alt="Epic Boutique Sibiu" className="mb-logo" />
          <p className="mb-poster-eyebrow">Minibar · Self-service</p>
          <p className="mb-poster-title">Scanează, plătește, servește-te</p>
          <div className="mb-poster-qr">
            {url && <QRCodeSVG value={url} size={220} level="M" bgColor="#ffffff" fgColor="#1a1613" />}
          </div>
          <ol>
            <li>1. Scanează codul cu camera telefonului.</li>
            <li>2. Alege produsele și plătește cu cardul.</li>
            <li>3. Ia produsele din minibar. Poftă bună!</li>
          </ol>
          <p className="mb-poster-url">{url}</p>
        </div>
      </div>
    </div>
  );
}
