import { sourceMeta } from '../utils/sourceMeta';
import { ClockIcon } from './Icons';
import { deadlineStatus } from '../utils/deadline';

export function SourceBadge({ source, name }) {
  const m = sourceMeta(source, name);
  return <span className={`badge tone-${m.tone}`}>{m.label}</span>;
}

// 마감 배지(spec F-08): 서버가 계산한 deadline으로 D-day를 보여준다.
// 지나지 않은 마감(1/15 마감·D-3·오늘 마감)은 같은 빨간 배지, 지난 마감("마감됨")만 회색.
// 날짜를 못 읽은 표기는 원문 그대로(빨간 배지).
export function DeadlineBadge({ deadline, raw, strong }) {
  const st = deadlineStatus(deadline);
  if (!st && !raw) return null;
  const text = st ? st.label : /마감/.test(raw) ? raw : `마감 ${raw}`;
  const closed = st?.closed ?? false;
  return (
    <span className={`badge badge-deadline${closed ? ' is-muted' : strong ? ' is-strong' : ''}`}>
      {strong && !closed && <ClockIcon width={14} height={14} />}
      {text}
    </span>
  );
}

export const NewBadge = ({ show }) => (show ? <span className="badge-new">NEW</span> : null);
