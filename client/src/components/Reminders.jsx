import { Link } from 'react-router-dom';
import { SourceBadge, DeadlineBadge } from './Badges';
import { sourceMeta } from '../utils/sourceMeta';
import { deadlineStatus, deadlineDateText } from '../utils/deadline';
import { BellIcon, CheckIcon } from './Icons';

const sinceText = (n) => (n.basis === 'viewed' ? `마지막 확인 후 ${n.days}일` : `북마크한 지 ${n.days}일`);
// 마감일이 있으면 마감일, 없으면 북마크·마지막 확인 후 경과일
const whenText = (n) => deadlineDateText(n.deadline) || sinceText(n);

// F-08 홈 맨 위 "이 공지 잊지 않으셨나요?" — 마감 7일 이내(24시간 미확인) 북마크 먼저, 그다음 72시간 넘게 다시 열지 않은 북마크. 최대 3개, 대상이 없으면 영역을 숨긴다.
// 데스크톱: 분홍 카드 안에 흰 카드 3개 / 모바일·태블릿(1023px 이하): 카드 밖 제목 + 한 장의 분홍 카드에 줄 목록(시안)
export default function Reminders({ items, onDismiss }) {
  if (!items.length) return null;
  return (
    <>
      <RemindersCompact items={items} onDismiss={onDismiss} />
      <RemindersWide items={items} onDismiss={onDismiss} />
    </>
  );
}

function RemindersCompact({ items, onDismiss }) {
  return (
    <section className="reminders-m" aria-label="북마크 리마인더">
      <div className="reminders-m-head">
        <h2>이 공지 잊지 않으셨나요?</h2>
        <span>북마크 후 다시 안 본 공지</span>
      </div>
      <ul className="reminders-m-list">
        {items.map((n) => (
          <li key={n.id}>
            <Link to={`/notices/${n.id}`} className="reminders-m-link">
              <span className="reminders-m-meta">
                <CompactDeadline deadline={n.deadline} />
                <b>{whenText(n)}</b>
                <span>{sourceMeta(n.source, n.sourceName).label}</span>
              </span>
              <span className="reminders-m-title">{n.title}</span>
            </Link>
            <button type="button" className="reminders-m-ok" onClick={() => onDismiss(n)} aria-label={`확인했어요: ${n.title}`} title="확인했어요">
              <CheckIcon width={16} height={16} />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

// 모바일 줄 목록: 마감 상태를 글자로(지나지 않은 마감은 빨강, 마감됨은 회색)
function CompactDeadline({ deadline }) {
  const st = deadlineStatus(deadline);
  if (!st || st.kind === 'later') return null; // 8일 이상 남은 마감은 옆의 날짜로 충분
  return <span className={`reminders-m-deadline${st.closed ? '' : ' is-urgent'}`}>{st.label}</span>;
}

function RemindersWide({ items, onDismiss }) {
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
                <DeadlineBadge deadline={n.deadline} raw={n.deadlineRaw} strong />
              </span>
              <span className="reminder-title">{n.title}</span>
            </Link>
            <div className="reminder-foot">
              {!n.deadline && <span className="reminder-since">{sinceText(n)}</span>}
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
