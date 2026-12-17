import { useI18n } from '../i18n';
import { LOCALES, LOCALE_NAMES } from '../i18n/locales';

export function LanguageSwitcher({ onPick }: { onPick?: () => void }) {
  const { locale, setLocale, t } = useI18n();
  return (
    <div className="lang" role="group" aria-label={t('lang.label')}>
      {LOCALES.map((l) => (
        <button key={l} type="button" lang={l} className="btn chip" aria-pressed={l === locale} onClick={() => {
            setLocale(l);
            onPick?.();
          }}>
          {LOCALE_NAMES[l]}
        </button>
      ))}
    </div>
  );
}
