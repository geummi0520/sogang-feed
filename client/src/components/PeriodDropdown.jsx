import { useEffect, useRef, useState } from 'react';
import { PERIODS } from '../utils/format';
import { CheckIcon, ChevronDown } from './Icons';

// 모바일 기간 드롭다운: 버튼 "1달 ▾" → 아래로 "최근 1주 / 최근 1달 / 전체 기간" 메뉴(선택 항목은 분홍 배경 + 체크)
export default function PeriodDropdown({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const current = PERIODS.find((p) => p.value === value) ?? PERIODS[0];

  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div className={`period-dd${open ? ' is-open' : ''}`} ref={ref}>
      <button type="button" className="period-dd-btn" aria-haspopup="listbox" aria-expanded={open} aria-label={`기간: ${current.long}`} onClick={() => setOpen((o) => !o)}>
        <span className="period-dd-label">
          {PERIODS.map((p) => (
            <span key={p.value} aria-hidden={p.value !== current.value} className={p.value === current.value ? 'is-current' : ''}>{p.label}</span>
          ))}
        </span>
        <ChevronDown width={16} height={16} aria-hidden="true" />
      </button>
      {open && (
        <ul className="period-dd-menu" role="listbox" aria-label="기간">
          {PERIODS.map((p) => (
            <li key={p.value}>
              <button
                type="button"
                role="option"
                aria-selected={p.value === value}
                className={p.value === value ? 'is-active' : ''}
                onClick={() => {
                  setOpen(false);
                  if (p.value !== value) onChange(p.value);
                }}
              >
                {p.long}
                {p.value === value && <CheckIcon width={18} height={18} />}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
