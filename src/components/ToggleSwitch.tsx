/** On/off switch (role="switch"): a knob slides in a track; the state is also written as On/Off, never colour alone. */
export function ToggleSwitch({ checked, onChange, label, onText, offText }: { checked: boolean; onChange: (v: boolean) => void; label: string; onText: string; offText: string }) {
  return (
    <button type="button" role="switch" aria-checked={checked} className="toggle" onClick={() => onChange(!checked)}>
      <span className="toggle-label">{label}</span>
      <span className="toggle-track" aria-hidden="true">
        <span className="toggle-state">{checked ? onText : offText}</span>
        <i className="toggle-knob" />
      </span>
    </button>
  );
}
