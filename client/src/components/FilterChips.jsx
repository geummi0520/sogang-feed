import { sourceMeta } from '../utils/sourceMeta';
import { PERIODS } from '../utils/format';
import PeriodToggle from './PeriodToggle';
import { ChevronDown } from './Icons';

// 모바일·태블릿 상단 한 줄: 가로로 넘기는 게시판 칩 + 오른쪽 기간
// 기간은 768px 이상이면 세그먼트(1주·1달·전체), 767px 이하면 드롭다운("1달 ▾")
export default function FilterChips({ sources, selected, onToggle, onClear, period, onPeriod }) {
  return (
    <div className="filter-chips">
      <div className="chip-row" role="group" aria-label="게시판">
        <button type="button" className={`chip${selected.length === 0 ? ' is-active' : ''}`} onClick={onClear} aria-pressed={selected.length === 0}>
          전체
        </button>
        {sources.map((s) => {
          const on = selected.includes(s.id);
          return (
            <button key={s.id} type="button" className={`chip${on ? ' is-active' : ''}`} onClick={() => onToggle(s.id)} aria-pressed={on} title={s.name}>
              {sourceMeta(s.id, s.name).chip}
            </button>
          );
        })}
      </div>
      <div className="chip-period">
        <PeriodToggle value={period} onChange={onPeriod} />
        <label className="period-select">
          <select value={period} onChange={(e) => onPeriod(e.target.value)} aria-label="기간">
            {PERIODS.map((p) => (
              <option key={p.value} value={p.value}>{p.label}</option>
            ))}
          </select>
          <ChevronDown width={16} height={16} aria-hidden="true" />
        </label>
      </div>
    </div>
  );
}
