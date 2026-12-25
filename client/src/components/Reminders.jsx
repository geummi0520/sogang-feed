import { Link } from 'react-router-dom';
import { SourceBadge, DeadlineBadge } from './Badges';
import { BellIcon, CheckIcon } from './Icons';

const sinceText = (n) => (n.basis === 'viewed' ? `마지막 확인 후 ${n.days}일` : `북마크한 지 ${n.days}일`);

// F-08 홈 맨 위 "이 공지 잊지 않으셨나요?" — 72시간 넘게 다시 열지 않은 북마크 최대 3개. 대상이 없으면 영역을 숨긴다.
export default function Reminders({ items, onDismiss }) {
  if (!items.length) return null;
  return (
    <section className="card reminders" aria-label="북마크 리마인더">
      <div className="reminders-head">
        <span className="bell"><BellIcon /></span>
        <div className="reminders-text">
          <h2>이 공지 잊지 않으셨나요?</h2>
          <p>북마크했지만 다시 열어보지 않은 공지예요</p>
        </div>
        <span className="reminders-count">{items.length}건</span>
      </div>
      <ul className="reminder-list">
        {items.map((n) => (
          <li key={n.id} className="reminder-item">
            <Link to={`/notices/${n.id}`} className="reminder-link">
              <span className="badge-row">
                <SourceBadge source={n.source} name={n.sourceName} />
                <DeadlineBadge raw={n.deadlineRaw} strong />
              </span>
              <span className="reminder-title">{n.title}</span>
            </Link>
            <div className="reminder-foot">
              <span className="reminder-since">{sinceText(n)}</span>
              <button type="button" className="reminder-ok" onClick={() => onDismiss(n)}>
                <CheckIcon width={16} height={16} />
                확인했어요
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
