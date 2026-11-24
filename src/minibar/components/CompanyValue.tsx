import type { CompanyField } from '../company';

// O valoare din COMPANY. Cele inventate pentru demo primesc eticheta „mock”.
export default function CompanyValue({ field }: { field: CompanyField }) {
  return (
    <>
      {field.value}
      {field.mock && (
        <span className="mb-tag" title="Valoare de exemplu, de înlocuit cu datele reale ale firmei">
          mock
        </span>
      )}
    </>
  );
}
