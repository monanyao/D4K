import type { KeyboardEvent } from 'react';
import type { RuleDef } from '../core/types';
import { useI18n } from '../i18n';

/** Steampunk three-position selector: a brass knob slides along a rail to the chosen rule. */
export function RuleSwitch({ rules, value, onChange }: { rules: readonly RuleDef[]; value: string; onChange: (id: string) => void }) {
  const { t } = useI18n();
  const idx = Math.max(0, rules.findIndex((r) => r.id === value));
  const move = (to: number) => onChange(rules[(to + rules.length) % rules.length].id);
  const onKeyDown = (e: KeyboardEvent) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') move(idx + 1);
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') move(idx - 1);
    else return;
    e.preventDefault();
    const group = e.currentTarget as HTMLElement;
    requestAnimationFrame(() => group.querySelector<HTMLElement>('[aria-checked="true"]')?.focus());
  };
  return (
    <div className="rules">
      <div className="rswitch" role="radiogroup" aria-label={t('rule.label')} onKeyDown={onKeyDown} style={{ ['--n' as string]: rules.length, ['--i' as string]: idx }}>
        <div className="rrail" aria-hidden="true">
          {rules.map((r) => <i key={r.id} />)}
        </div>
        <div className="rknob" aria-hidden="true"><i /></div>
        {rules.map((r, k) => (
          <button
            key={r.id}
            type="button"
            role="radio"
            aria-checked={k === idx}
            tabIndex={k === idx ? 0 : -1}
            className="ropt"
            title={t(r.descKey as 'rule.poker.desc')}
            onClick={() => onChange(r.id)}
          >
            <span className="rlabel">{t(r.nameKey as 'rule.poker')}</span>
          </button>
        ))}
      </div>
      <p className="rdesc">{t(rules[idx].descKey as 'rule.poker.desc')}</p>
    </div>
  );
}
