import { Link } from 'react-router-dom';
import NoticeCard from './NoticeCard';
import { ChevronDown, SearchIcon } from './Icons';
import { periodLabel } from '../utils/format';

function Skeleton() {
  return (
    <ul className="notice-items" aria-hidden="true">
      {[78, 64, 70, 56, 66].map((w, i) => (
        <li key={i} className="notice-card skeleton">
          <span className="sk sk-badge" />
          <span className="sk sk-title" style={{ width: `${w}%` }} />
          <span className="sk sk-date" />
        </li>
      ))}
    </ul>
  );
}

// 로딩 / 오류 / 결과 없음 / 목록 상태를 구분해서 보여준다(F-05).
export default function NoticeList({ ref, list, query, period, onAllPeriod, feed = 'all', onFeed }) {
  const { status, items, total, hasMore, moreStatus, error, loadMore, reload, refreshing, appendedFrom, subscriptionsEmpty } = list;
  const searching = Boolean(query);
  const meta =
    status === 'loading' || refreshing
      ? '불러오는 중…'
      : status === 'error'
        ? ''
        : [searching && `‘${query}’`, periodLabel(period), `${total.toLocaleString()}건`].filter(Boolean).join(' · ');

  return (
    <section ref={ref} className="card list-card" aria-busy={status === 'loading' || refreshing}>
      <div className="card-head">
        <div className="feed-tabs" role="tablist" aria-label="피드">
          <button type="button" role="tab" aria-selected={feed === 'all'} className={feed === 'all' ? 'is-active' : ''} onClick={() => onFeed?.('all')}>
            {searching ? '전체 검색' : '전체 공지'}
          </button>
          <button type="button" role="tab" aria-selected={feed === 'subscribed'} className={feed === 'subscribed' ? 'is-active' : ''} onClick={() => onFeed?.('subscribed')}>
            내 피드
          </button>
        </div>
        <span className="card-meta">{meta}</span>
      </div>

      {status === 'loading' && <Skeleton />}

      {status === 'error' && (
        <div className="state-box">
          <p className="state-title">공지를 불러오지 못했어요</p>
          <p className="state-desc">{error}</p>
          <button type="button" className="btn btn-outline" onClick={reload}>다시 시도</button>
        </div>
      )}

      {/* F-02: 구독이 비어 있으면 전체로 바꾸지 않고 구독 설정을 안내 */}
      {status === 'ready' && !refreshing && subscriptionsEmpty && (
        <div className="state-box">
          <span className="state-icon"><SearchIcon width={28} height={28} /></span>
          <p className="state-title">구독할 게시판을 선택해 주세요</p>
          <p className="state-desc">마이페이지에서 게시판을 구독하면<br />그 게시판의 공지만 모아서 보여 드려요.</p>
          <Link to="/me" className="btn btn-primary">구독 게시판 선택하기</Link>
        </div>
      )}

      {status === 'ready' && !refreshing && !subscriptionsEmpty && items.length === 0 && (
        <div className="state-box">
          <span className="state-icon"><SearchIcon width={28} height={28} /></span>
          {searching ? (
            <>
              <p className="state-title">‘{query}’에 대한<br />공지를 찾지 못했어요</p>
              <p className="state-desc">
                단어 수를 줄이거나 다른 표현으로 검색해 보세요.
                {period !== 'all' && <><br />기간을 ‘전체’로 바꾸면 이전 공지까지 찾아봐요.</>}
              </p>
            </>
          ) : (
            <>
              <p className="state-title">이 조건에 맞는 공지가 없어요</p>
              <p className="state-desc">{period !== 'all' ? '기간을 ‘전체’로 바꾸면 이전 공지까지 볼 수 있어요.' : '다른 게시판을 선택해 보세요.'}</p>
            </>
          )}
          {period !== 'all' && (
            <button type="button" className="btn btn-primary" onClick={onAllPeriod}>
              기간 ‘전체’로 다시 {searching ? '검색' : '보기'}
            </button>
          )}
        </div>
      )}

      {status === 'ready' && items.length > 0 && (
        <>
          <ul className={`notice-items${refreshing ? ' is-refreshing' : ''}`}>
            {items.map((n, i) => (
              <NoticeCard key={n.id} notice={n} query={query} appended={appendedFrom != null && i >= appendedFrom} />
            ))}
          </ul>
          {hasMore && !refreshing && (
            <button type="button" className="more-btn" onClick={loadMore} disabled={moreStatus === 'loading'}>
              {moreStatus === 'loading' ? (
                '불러오는 중…'
              ) : (
                <>
                  {moreStatus === 'error' ? '다시 시도' : '더 보기'}
                  <span className="more-count">{items.length} / {total}</span>
                  <ChevronDown width={18} height={18} />
                </>
              )}
            </button>
          )}
        </>
      )}
    </section>
  );
}
