import { useEffect, useRef, useState } from 'react';
import { useI18n } from '../i18n';
import { LanguageSwitcher } from './LanguageSwitcher';
import { Gear } from './Gear';

/** Gear button (top-right) that opens a small settings panel. Currently holds the language choice. */
export function SettingsMenu() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const wrap = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    wrap.current?.querySelector<HTMLElement>('.panel button')?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      if (wrap.current && !wrap.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onDown);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onDown);
    };
  }, [open]);

  return (
    <div className="settings" ref={wrap}>
      <button
        ref={button}
        type="button"
        className="btn round gear-btn"
        aria-label={t('settings.title')}
        aria-expanded={open}
        aria-controls="settings-panel"
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true" focusable="false" width="26" height="26">
          <g fill="currentColor" style={{ ['--gear-hole' as string]: '#f9ecc6' }}><Gear cx={50} cy={50} r={46} teeth={8} hole={0.3} /></g>
        </svg>
      </button>
      {open && (
        <div id="settings-panel" className="panel" role="group" aria-label={t('settings.title')}>
          <strong>{t('settings.title')}</strong>
          <span className="panel-label">{t('lang.label')}</span>
          <LanguageSwitcher onPick={() => setOpen(false)} />
        </div>
      )}
    </div>
  );
}
