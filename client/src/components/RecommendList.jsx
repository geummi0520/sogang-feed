import { Link } from 'react-router-dom';
import NoticeCard from './NoticeCard';
import FeedTabs from './FeedTabs';
import { SearchIcon } from './Icons';

const SCOPES = [
  { value: 'all', label: '전체 게시판' },
  { value: 'subscribed', label: '구독 게시판' },
];

// 대체 목록(최근 공지)일 때의 안내. 개인화 추천이라고 표시하지 않는다(spec F-10).
function FallbackNote({ reason }) {
  if (reason === 'no-match')
    return <p className="rec-note">관심 키워드·북마크와 맞는 최근 30일 공지가 없어서 <b>최근 공지</b>를 보여 드려요. <Link to="/me">키워드 바꾸기</Link></p>;
  return <p className="rec-note">관심 키워드를 등록하거나 공지를 북마크하면 맞춤 추천을 받을 수 있어요. 지금은 <b>최근 공지</b>를 보여 드려요. <Link to="/me">키워드 등록하기</Link></p>;
}

// 홈 '추천' 탭(F-10): 맞춤 추천 최대 5개(추천 이유 표시) 또는 최근 공지
export default function RecommendList({ ref, rec, scope, onScope, tabs }) {
  const { status, data, error, reload } = rec;
  const personalized = data?.mode === 'personalized';
  const meta = status === 'loading' || status === 'refreshing' ? '불러오는 중…' : data ? (personalized ? `맞춤 추천 ${data.items.length}개` : '최근 공지') : '';

  return (
    <section ref={ref} className="card list-card" aria-busy={status === 'loading' || status === 'refreshing'}>
      <div className="card-head">
        <FeedTabs {...tabs} />
        <span className="card-meta">{meta}</span>
      </div>
      <div className="rec-scope" role="radiogroup" aria-label="추천 범위">
        {SCOPES.map((s) => (
          <button key={s.value} type="button" role="radio" aria-checked={scope === s.value} className={`chip${scope === s.value ? ' is-active' : ''}`} onClick={() => onScope(s.value)}>
            {s.label}
          </button>
        ))}
      </div>

      {status === 'loading' && <p className="rec-loading">추천을 계산하는 중…</p>}

      {status === 'error' && (
        <div className="state-box">
          <p className="state-title">추천을 불러오지 못했어요</p>
          <p className="state-desc">{error}</p>
          <button type="button" className="btn btn-outline" onClick={reload}>다시 시도</button>
        </div>
      )}

      {data && status !== 'loading' && status !== 'error' && (
        data.subscriptionsEmpty ? (
          <div className="state-box">
            <span className="state-icon"><SearchIcon width={28} height={28} /></span>
            <p className="state-title">구독할 게시판을 선택해 주세요</p>
            <p className="state-desc">구독 게시판 추천은 구독한 게시판의 공지 중에서 골라 드려요.</p>
            <Link to="/me" className="btn btn-primary">구독 게시판 선택하기</Link>
          </div>
        ) : (
          <>
            {personalized ? <p className="rec-note">관심 키워드·북마크한 공지의 태그·구독 게시판을 최근 30일 공지와 비교해 골랐어요.</p> : <FallbackNote reason={data.fallbackReason} />}
            {data.items.length === 0 ? (
              <p className="rec-loading">최근 30일 공지가 없어요.</p>
            ) : (
              <ul className={`notice-items${status === 'refreshing' ? ' is-refreshing' : ''}`}>
                {data.items.map((n) => (
                  <NoticeCard key={n.id} notice={n} reasons={personalized ? n.reasons : null} />
                ))}
              </ul>
            )}
          </>
        )
      )}
    </section>
  );
}
