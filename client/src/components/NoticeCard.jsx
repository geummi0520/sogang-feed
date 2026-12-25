import { Link } from 'react-router-dom';
import { SourceBadge, DeadlineBadge, NewBadge } from './Badges';
import Highlight from './Highlight';
import { StarIcon } from './Icons';
import { formatDate } from '../utils/format';

// 북마크 버튼은 자리만(F-07에서 연결). 지금은 눌러도 상세로 이동하지 않게만 막는다.
export default function NoticeCard({ notice, query, appended }) {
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
        <time className="notice-date" dateTime={notice.date}>{formatDate(notice.date)}</time>
      </Link>
      <button
        type="button"
        className={`star-btn${notice.bookmarked ? ' is-on' : ''}`}
        aria-label="북마크 (로그인 후 사용)"
        title="로그인하면 북마크할 수 있어요"
        aria-disabled="true"
      >
        <StarIcon filled={notice.bookmarked} />
      </button>
    </li>
  );
}
