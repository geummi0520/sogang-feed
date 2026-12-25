import { sourceMeta } from '../utils/sourceMeta';
import PeriodToggle from './PeriodToggle';

// 데스크톱 좌측: 게시판(복수 선택)과 기간. 아무것도 고르지 않으면 전체 게시판.
export default function FilterPanel({ disabled = false, sources, selected, onToggle, onClear, period, onPeriod }) {
  return (
    <aside className={`filter-panel${disabled ? ' is-disabled' : ''}`} inert={disabled || undefined}>
      {disabled && <p className="panel-note">추천에는 게시판·기간 필터가 적용되지 않아요.</p>}
      <h2 className="panel-label">게시판</h2>
      <ul className="board-list">
        <li>
          <button type="button" className={`board-item${selected.length === 0 ? ' is-active' : ''}`} onClick={onClear} aria-pressed={selected.length === 0}>
            <span className="board-dot is-all" />
            전체 게시판
          </button>
        </li>
        {sources.map((s) => {
          const m = sourceMeta(s.id, s.name);
          const on = selected.includes(s.id);
          return (
            <li key={s.id}>
              <button type="button" className={`board-item${on ? ' is-active' : ''}`} onClick={() => onToggle(s.id)} aria-pressed={on} title={s.name}>
                <span className={`board-dot tone-${m.tone}${on ? ' is-on' : ''}`} />
                {m.label}
              </button>
            </li>
          );
        })}
      </ul>
      <h2 className="panel-label">기간</h2>
      <PeriodToggle value={period} onChange={onPeriod} />
    </aside>
  );
}
