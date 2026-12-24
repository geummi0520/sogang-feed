import { sourceMeta } from '../utils/sourceMeta';
import { ClockIcon } from './Icons';

export function SourceBadge({ source, name }) {
  const m = sourceMeta(source, name);
  return <span className={`badge tone-${m.tone}`}>{m.label}</span>;
}

// 마감일은 계산하지 않고 제목의 표기를 그대로 보여준다(spec F-08 마감 표기 처리).
export function DeadlineBadge({ raw, strong }) {
  if (!raw) return null;
  const text = /마감/.test(raw) ? raw : `마감 ${raw}`;
  return (
    <span className={`badge badge-deadline${strong ? ' is-strong' : ''}`}>
      {strong && <ClockIcon width={14} height={14} />}
      {text}
    </span>
  );
}

export const NewBadge = ({ show }) => (show ? <span className="badge-new">NEW</span> : null);
