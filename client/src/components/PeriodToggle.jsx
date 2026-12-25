import { PERIODS } from '../utils/format';

export default function PeriodToggle({ value, onChange }) {
  return (
    <div
      className="segmented"
      role="radiogroup"
      aria-label="기간"
      style={{ '--count': PERIODS.length, '--idx': Math.max(0, PERIODS.findIndex((p) => p.value === value)) }}
    >
      <span className="segmented-thumb" aria-hidden="true" />
      {PERIODS.map((p) => (
        <button
          key={p.value}
          type="button"
          role="radio"
          aria-checked={value === p.value}
          className={value === p.value ? 'is-active' : ''}
          onClick={() => onChange(p.value)}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
