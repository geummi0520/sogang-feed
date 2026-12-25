import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { fetchNotice, fetchNotices, recordView } from '../services/api';
import BookmarkButton from '../components/BookmarkButton';
import Highlight from '../components/Highlight';
import { useAuth } from '../context/AuthContext';
import { dropReminder } from '../hooks/useReminders';
import { SourceBadge, DeadlineBadge, NewBadge } from '../components/Badges';
import { ChevronLeft, ExternalIcon, FileIcon, ShareIcon } from '../components/Icons';
import { formatDate, formatDateWithWeekday, hostOf } from '../utils/format';
import { sourceMeta } from '../utils/sourceMeta';

const PREVIEW_FOLD = 260; // 모바일에서 이 글자 수보다 길면 접어 둔다

function useNotice(id) {
  const [state, setState] = useState({ status: 'loading', notice: null, error: null, code: 0 });
  const [nonce, setNonce] = useState(0);
  useEffect(() => {
    const ctrl = new AbortController();
    setState({ status: 'loading', notice: null, error: null, code: 0 });
    fetchNotice(id, { signal: ctrl.signal })
      .then((notice) => setState({ status: 'ready', notice, error: null, code: 200 }))
      .catch((e) => e.name !== 'AbortError' && setState({ status: 'error', notice: null, error: e.message, code: e.status }));
    return () => ctrl.abort();
  }, [id, nonce]);
  return { ...state, retry: () => setNonce((n) => n + 1) };
}

// 같은 게시판의 최신 공지 3개(현재 공지 제외)
function useRelated(notice) {
  const [items, setItems] = useState([]);
  useEffect(() => {
    if (!notice) return;
    const ctrl = new AbortController();
    fetchNotices({ sources: [notice.source], period: 'all' }, { signal: ctrl.signal })
      .then((r) => setItems(r.items.filter((n) => n.id !== notice.id).slice(0, 3)))
      .catch(() => setItems([]));
    return () => ctrl.abort();
  }, [notice]);
  return items;
}

function Actions({ notice, className }) {
  return (
    <div className={className}>
      <BookmarkButton notice={notice} variant="full" />
      <a className="btn btn-primary" href={notice.url} target="_blank" rel="noopener noreferrer">
        원문 보기 <ExternalIcon width={18} height={18} />
      </a>
    </div>
  );
}

export default function NoticeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { status, notice, error, code, retry } = useNotice(id);
  const related = useRelated(notice);
  const { status: authStatus } = useAuth();

  // 실제로 상세를 열었을 때 열람 기록(로그인 사용자, 북마크한 공지만 서버가 반영). 실패해도 화면에는 영향 없음.
  useEffect(() => {
    if (authStatus === 'user' && notice?.id === id) {
      dropReminder(id); // 열람하면 리마인더에서 즉시 빠진다(F-08)
      recordView(id).catch(() => {});
    }
  }, [authStatus, notice, id]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    setExpanded(false);
  }, [id]);

  // 앱 안에서 들어왔으면 뒤로(목록 상태 복원), 주소로 바로 들어왔으면 홈으로
  const goBack = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));
  const label = notice ? sourceMeta(notice.source, notice.sourceName).label : '';

  async function share() {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: notice?.title, url });
      else {
        await navigator.clipboard.writeText(url);
        alert('링크를 복사했어요.');
      }
    } catch {
      /* 사용자가 취소 */
    }
  }

  return (
    <main className="page detail">
      <div className="detail-topbar">
        <button type="button" className="back-btn" onClick={goBack}>
          <ChevronLeft /> <span className="hide-mobile">목록으로</span>
          <span className="show-mobile detail-topbar-title">{label}</span>
        </button>
        {notice && (
          <nav className="breadcrumb hide-mobile" aria-label="위치">
            <Link to="/">홈</Link> › <Link to={`/?sources=${notice.source}`}>{label}</Link> › 공지 상세
          </nav>
        )}
        {notice && (
          <button type="button" className="icon-btn show-mobile" onClick={share} aria-label="공유">
            <ShareIcon />
          </button>
        )}
      </div>

      {status === 'loading' && (
        <div className="detail-grid">
          <section className="card detail-main skeleton" aria-busy="true">
            <span className="sk sk-badge" />
            <span className="sk sk-title" style={{ width: '70%', height: 32 }} />
            <span className="sk sk-date" style={{ width: '40%' }} />
            <span className="sk sk-date" style={{ width: '50%' }} />
          </section>
        </div>
      )}

      {status === 'error' && (
        <section className="card state-box">
          <p className="state-title">{code === 404 || code === 400 ? '공지를 찾을 수 없어요' : '공지를 불러오지 못했어요'}</p>
          <p className="state-desc">{code === 404 || code === 400 ? '삭제되었거나 잘못된 주소예요.' : error}</p>
          <div className="state-actions">
            {code !== 404 && code !== 400 && <button type="button" className="btn btn-outline" onClick={retry}>다시 시도</button>}
            <Link to="/" className="btn btn-primary">목록으로</Link>
          </div>
        </section>
      )}

      {status === 'ready' && notice && (
        <div className="detail-grid">
          <div className="detail-col">
            <section className="card detail-main">
              <div className="badge-row">
                <SourceBadge source={notice.source} name={notice.sourceName} />
                <DeadlineBadge deadline={notice.deadline} raw={notice.deadlineRaw} strong />
                <NewBadge show={notice.isNew} />
              </div>
              <h1 className="detail-title"><Highlight text={notice.title} /></h1>
              <dl className="meta">
                <dt>게시판</dt>
                <dd>{notice.sourceName}</dd>
                {notice.category && (<><dt>분류</dt><dd>{notice.category}</dd></>)}
                <dt>게시일</dt>
                <dd>{formatDateWithWeekday(notice.date)}</dd>
                {notice.views != null && (<><dt>조회수</dt><dd>{notice.views.toLocaleString()}</dd></>)}
                <dt>출처</dt>
                <dd>
                  <a href={notice.url} target="_blank" rel="noopener noreferrer" className="link">{hostOf(notice.url)}</a>
                </dd>
                {notice.tags?.length > 0 && (
                  <>
                    <dt>태그</dt>
                    <dd className="tag-list">{notice.tags.map((t) => <span key={t} className="tag">#{t}</span>)}</dd>
                  </>
                )}
              </dl>
              {notice.deadlineRaw && (
                <div className="deadline-box">
                  <div>
                    <p className="deadline-label">마감 표기</p>
                    <p className="deadline-value">{notice.deadlineRaw}</p>
                  </div>
                  <p className="deadline-note">제목의 표기로 마감일을 계산했어요.<br />정확한 일정은 원문에서 확인하세요.</p>
                </div>
              )}
              <Actions notice={notice} className="detail-actions hide-mobile" />
            </section>

            <section className="card detail-body">
              <h2>미리보기</h2>
              {notice.excerpt ? (
                <div className={`preview${!expanded && notice.excerpt.length > PREVIEW_FOLD ? ' is-folded' : ''}`}>
                  <p>{notice.excerpt}</p>
                </div>
              ) : (
                <p className="preview-empty">텍스트 미리보기가 없는 공지예요. 이미지나 첨부파일로 된 공지일 수 있어요.</p>
              )}
              {!expanded && notice.excerpt?.length > PREVIEW_FOLD && (
                <button type="button" className="btn btn-outline btn-block show-mobile" onClick={() => setExpanded(true)}>
                  미리보기 더보기
                </button>
              )}
              <p className="body-note">게시판에서 가져온 앞부분 미리보기예요. 전체 내용, 표, 이미지는 ‘원문 보기’에서 확인하세요.</p>
            </section>
          </div>

          <aside className="detail-col detail-side">
            <section className="card side-card">
              <div className="card-head">
                <h2>첨부파일</h2>
                <span className="card-meta">원문 사이트에서 받아요</span>
              </div>
              <a className="file-row" href={notice.url} target="_blank" rel="noopener noreferrer">
                <span className="file-icon"><FileIcon /></span>
                <span>
                  <strong>원문 페이지에서 확인</strong>
                  <small>{hostOf(notice.url)}</small>
                </span>
                <ExternalIcon width={18} height={18} />
              </a>
            </section>

            {related.length > 0 && (
              <section className="card side-card">
                <div className="card-head">
                  <h2>관련 공지</h2>
                  <span className="card-meta">같은 게시판 최신</span>
                </div>
                <ul className="related-list">
                  {related.map((n) => (
                    <li key={n.id}>
                      <Link to={`/notices/${n.id}`}>
                        <div className="badge-row">
                          <SourceBadge source={n.source} name={n.sourceName} />
                          <DeadlineBadge deadline={n.deadline} raw={n.deadlineRaw} />
                        </div>
                        <p className="related-title"><Highlight text={n.title} /></p>
                        <time className="notice-date">{formatDate(n.date)}</time>
                      </Link>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </aside>

          <Actions notice={notice} className="detail-actions-mobile show-mobile" />
        </div>
      )}
    </main>
  );
}
