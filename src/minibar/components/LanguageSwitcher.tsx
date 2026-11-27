import { LANGS, useI18n } from '../i18n';

// Selectorul ro / en / de, ca cel din antetul epicboutique.ro. Alegerea se ține în browser („epic-lang”).
export default function LanguageSwitcher() {
  const { lang, setLang, t } = useI18n();
  return (
    <div className="mb-topbar">
      <div className="mb-lang" role="group" aria-label={t('lang.label')}>
        {LANGS.map((code) => (
          <button key={code} type="button" lang={code} aria-pressed={lang === code} onClick={() => setLang(code)}>
            {code}
          </button>
        ))}
      </div>
    </div>
  );
}
