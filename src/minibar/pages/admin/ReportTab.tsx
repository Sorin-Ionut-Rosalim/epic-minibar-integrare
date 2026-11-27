import { Download } from 'lucide-react';
import { useState } from 'react';
import { saveSettings } from '../../api';
import { downloadCsv, ordersCsv, topProductsCsv } from '../../lib/csv';
import { baniToInput, formatLei, localDayKey, parseLei } from '../../lib/format';
import { buildReport, ordersInPeriod, type Period } from '../../lib/reports';
import type { Order, Settings } from '../../types';

interface Props {
  orders: Order[];
  settings: Settings;
  onChanged: () => void;
}

// Raport pe zi sau pe lună: vânzări, comenzi plătite, comision NETOPIA estimat, cele mai vândute produse.
export default function ReportTab({ orders, settings, onChanged }: Props) {
  const today = localDayKey(new Date());
  const [period, setPeriod] = useState<Period>({ kind: 'zi', value: today });
  const periodOrders = ordersInPeriod(orders, period);
  const report = buildReport(periodOrders, settings);

  return (
    <section className="mb-stack-lg">
      <div className="mb-between" style={{ alignItems: 'flex-end' }}>
        <div className="mb-row" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
          <div>
            <span className="mb-label">Perioadă</span>
            <div className="mb-segment">
              {(['zi', 'luna'] as const).map((kind) => (
                <button
                  key={kind}
                  type="button"
                  aria-pressed={period.kind === kind}
                  onClick={() => setPeriod({ kind, value: kind === 'zi' ? today : today.slice(0, 7) })}
                >
                  {kind === 'zi' ? 'Zilnic' : 'Lunar'}
                </button>
              ))}
            </div>
          </div>
          <div>
            <label className="mb-label" htmlFor="mb-period">
              {period.kind === 'zi' ? 'Ziua' : 'Luna'}
            </label>
            <input
              id="mb-period"
              type={period.kind === 'zi' ? 'date' : 'month'}
              className="mb-field mb-field--sm"
              value={period.value}
              onChange={(e) => e.target.value && setPeriod({ kind: period.kind, value: e.target.value })}
            />
          </div>
        </div>
        <div className="mb-row" style={{ flexWrap: 'wrap' }}>
          <button
            type="button"
            className="mb-btn mb-btn--ghost"
            disabled={periodOrders.length === 0}
            onClick={() => downloadCsv(`comenzi-minibar-${period.value}.csv`, ordersCsv(periodOrders))}
          >
            <Download className="mb-icon" aria-hidden /> Comenzi CSV
          </button>
          <button
            type="button"
            className="mb-btn mb-btn--ghost"
            disabled={report.topProducts.length === 0}
            onClick={() => downloadCsv(`produse-vandute-${period.value}.csv`, topProductsCsv(report.topProducts))}
          >
            <Download className="mb-icon" aria-hidden /> Produse CSV
          </button>
        </div>
      </div>

      <dl className="mb-stats">
        <Stat label="Vânzări (cu TVA)" value={formatLei(report.salesBani)} gold />
        <Stat label="Comenzi plătite" value={String(report.orderCount)} />
        <Stat label="TVA colectat" value={formatLei(report.vatBani)} />
        <Stat label="Comision estimat" value={formatLei(report.feeBani)} />
        <Stat label="Rămâne (estimat)" value={formatLei(report.netBani)} />
      </dl>

      <div>
        <h2 className="mb-h2" style={{ marginBottom: 12 }}>
          Cele mai vândute produse
        </h2>
        {report.topProducts.length === 0 ? (
          <p className="mb-card mb-card--pad mb-center mb-small">Nicio vânzare în perioada aleasă.</p>
        ) : (
          <div className="mb-card mb-table-wrap">
            <table className="mb-table">
              <thead>
                <tr>
                  <th>Produs</th>
                  <th className="mb-right">Bucăți</th>
                  <th className="mb-right">Vânzări</th>
                </tr>
              </thead>
              <tbody>
                {report.topProducts.map((p, index) => (
                  <tr key={p.name}>
                    <td>
                      <span className="mb-muted mb-num" style={{ marginRight: 8 }}>
                        {index + 1}.
                      </span>
                      {p.name}
                    </td>
                    <td className="mb-right mb-num">{p.quantity}</td>
                    <td className="mb-right mb-num">{formatLei(p.revenueBani)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <VatSettings key={String(settings.vatPayer)} settings={settings} onChanged={onChanged} />
      <FeeSettings key={`${settings.feePercent}-${settings.feeFixedBani}`} settings={settings} onChanged={onChanged} />
    </section>
  );
}

function Stat({ label, value, gold }: { label: string; value: string; gold?: boolean }) {
  return (
    <div className={`mb-card mb-stat ${gold ? 'mb-stat--gold' : ''}`}>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

// Comutatorul „plătitor de TVA”. Oprit: comenzile au 0% TVA. Pornit: comenzile NOI primesc cota fiecărui produs
// (din „Stoc & produse”); prețurile rămân aceleași, cu TVA inclus. Comenzile deja făcute nu se schimbă.
function VatSettings({ settings, onChanged }: { settings: Settings; onChanged: () => void }) {
  const [vatPayer, setVatPayer] = useState(settings.vatPayer);
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    const text = vatPayer
      ? 'Pornești TVA-ul? De acum, comenzile noi vor avea TVA după cota fiecărui produs. Prețurile rămân aceleași.'
      : 'Oprești TVA-ul? Comenzile noi vor avea 0% TVA.';
    if (!window.confirm(text)) return;
    try {
      await saveSettings({ ...settings, vatPayer });
      setMessage('Salvat.');
      onChanged();
    } catch (error) {
      setMessage(`Nu s-a salvat: ${error instanceof Error ? error.message : error}`);
    }
  }

  return (
    <div className="mb-card mb-card--pad mb-stack">
      <h2 className="mb-h2">TVA</h2>
      <p className="mb-small">
        {settings.vatPayer
          ? 'Firma e plătitoare de TVA: comenzile noi au TVA după cota fiecărui produs.'
          : 'Firma nu e plătitoare de TVA: comenzile au 0% TVA. Cotele pe produse sunt pregătite în „Stoc & produse”.'}
      </p>
      <div className="mb-row" style={{ flexWrap: 'wrap' }}>
        <label className="mb-check">
          <input type="checkbox" checked={vatPayer} onChange={(e) => setVatPayer(e.target.checked)} />
          Firmă plătitoare de TVA
        </label>
        <button type="button" className="mb-btn mb-btn--ghost" disabled={vatPayer === settings.vatPayer} onClick={save}>
          Salvează
        </button>
        {message && (
          <span role="status" className="mb-small">
            {message}
          </span>
        )}
      </div>
    </div>
  );
}

function FeeSettings({ settings, onChanged }: { settings: Settings; onChanged: () => void }) {
  const [percent, setPercent] = useState(String(settings.feePercent).replace('.', ','));
  const [fixed, setFixed] = useState(baniToInput(settings.feeFixedBani));
  const [message, setMessage] = useState<string | null>(null);

  async function save() {
    const feePercent = Number(percent.trim().replace(',', '.'));
    const feeFixedBani = parseLei(fixed);
    if (!Number.isFinite(feePercent) || feePercent < 0 || feePercent > 100 || feeFixedBani === null) {
      setMessage('Valorile nu sunt valide.');
      return;
    }
    try {
      await saveSettings({ ...settings, feePercent, feeFixedBani });
      setMessage('Salvat.');
      onChanged();
    } catch (error) {
      setMessage(`Nu s-a salvat: ${error instanceof Error ? error.message : error}`);
    }
  }

  return (
    <div className="mb-card mb-card--pad mb-stack">
      <h2 className="mb-h2">Comision procesator (estimare)</h2>
      <p className="mb-small">
        Se aplică la fiecare comandă plătită: procent din total + sumă fixă. Valorile reale sunt cele din contractul
        NETOPIA.
      </p>
      <div className="mb-row" style={{ alignItems: 'flex-end', flexWrap: 'wrap' }}>
        <div style={{ width: 128 }}>
          <label className="mb-label" htmlFor="mb-fee-percent">
            Procent (%)
          </label>
          <input id="mb-fee-percent" className="mb-field mb-field--sm" inputMode="decimal" value={percent} onChange={(e) => setPercent(e.target.value)} />
        </div>
        <div style={{ width: 128 }}>
          <label className="mb-label" htmlFor="mb-fee-fixed">
            Fix (lei)
          </label>
          <input id="mb-fee-fixed" className="mb-field mb-field--sm" inputMode="decimal" value={fixed} onChange={(e) => setFixed(e.target.value)} />
        </div>
        <button type="button" className="mb-btn mb-btn--ghost" onClick={save}>
          Salvează
        </button>
        {message && (
          <span role="status" className="mb-small">
            {message}
          </span>
        )}
      </div>
    </div>
  );
}
