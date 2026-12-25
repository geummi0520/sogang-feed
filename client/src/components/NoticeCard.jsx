import { Link } from 'react-router-dom';
import { SourceBadge, DeadlineBadge, NewBadge } from './Badges';
import Highlight from './Highlight';
import BookmarkButton from './BookmarkButton';
import { formatDate } from '../utils/format';

// extra: 날짜 옆에 덧붙일 문구(예: 마이페이지의 "12/24 저장") / reasons: 추천 이유(F-10, 한 줄씩)
export default function NoticeCard({ notice, query, appended, extra, reasons }) {
  return (
    <li className={`notice-card${appended ? ' is-appended' : ''}`}>
      <Link to={`/notices/${notice.id}`} className="notice-link">
        <div className="badge-row">
          <SourceBadge source={notice.source} name={notice.sourceName} />
          <DeadlineBadge raw={notice.deadlineRaw} />
          <NewBadge show={notice.isNew} />
        </div>
        <h3 className="notice-title">
          <Highlight text={notice.title} query={query} />
        </h3>
        <p className="notice-date">
          <time dateTime={notice.date}>{formatDate(notice.date)}</time>
          {extra && <span className="notice-extra"> · {extra}</span>}
        </p>
        {reasons?.length > 0 && (
          <ul className="rec-reasons">
            {reasons.map((r) => <li key={r}>{r}</li>)}
          </ul>
        )}
      </Link>
      <BookmarkButton notice={notice} />
    </li>
  );
}
