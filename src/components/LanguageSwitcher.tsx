import { useI18n } from '../i18n';
import { LOCALES, LOCALE_NAMES } from '../i18n/locales';

export function LanguageSwitcher() {
  const { locale, setLocale, t, announcement } = useI18n();
  return (
    <div className="lang" role="group" aria-label={t('lang.label')}>
      {LOCALES.map((l) => (
        <button key={l} type="button" lang={l} className="btn chip" aria-pressed={l === locale} onClick={() => setLocale(l)}>
          {LOCALE_NAMES[l]}
        </button>
      ))}
      <span className="sr-only" role="status" aria-live="polite">
        {announcement}
      </span>
    </div>
  );
}
