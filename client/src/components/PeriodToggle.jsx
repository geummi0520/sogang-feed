import { PERIODS } from '../utils/format';

export default function PeriodToggle({ value, onChange }) {
  return (
    <div className="segmented" role="radiogroup" aria-label="기간">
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
