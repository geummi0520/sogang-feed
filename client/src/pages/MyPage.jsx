import { useCallback, useEffect, useState } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useBookmarks } from '../context/BookmarkContext';
import { fetchBookmarks } from '../services/api';
import NoticeCard from '../components/NoticeCard';
import { ChevronDown, StarIcon, UserIcon } from '../components/Icons';
import { formatDate, formatKstShort } from '../utils/format';

// 북마크 목록(최근 저장 순). 별을 눌러 해제해도 목록에서 바로 지우지 않고 흐리게 남겨 둔다(다시 누르면 복구).
function useBookmarkList() {
  const [state, setState] = useState({ status: 'loading', items: [], total: 0, page: 0, hasMore: false, error: null, more: 'idle' });

  const load = useCallback(async (page) => {
    setState((s) => (page === 1 ? { ...s, status: 'loading', error: null } : { ...s, more: 'loading' }));
    try {
      const r = await fetchBookmarks(page);
      setState((s) => ({
        status: 'ready',
        items: page === 1 ? r.items : [...s.items, ...r.items.filter((n) => !s.items.some((x) => x.id === n.id))],
        total: r.total,
        page: r.page,
        hasMore: r.hasMore,
        error: null,
        more: 'idle',
      }));
    } catch (e) {
      setState((s) => (page === 1 ? { ...s, status: 'error', error: e.message } : { ...s, more: 'error' }));
    }
  }, []);

  useEffect(() => {
    load(1);
  }, [load]);
  return { ...state, reload: () => load(1), loadMore: () => load(state.page + 1) };
}

function BookmarkSection() {
  const list = useBookmarkList();
  const { isBookmarked } = useBookmarks();
  const removedHere = list.items.filter((n) => !isBookmarked(n)).length;
  const count = Math.max(0, list.total - removedHere);

  return (
    <section className="card list-card my-bookmarks">
      <div className="card-head">
        <div>
          <h2>북마크</h2>
          <p className="card-sub">최근 저장한 순으로 보여요</p>
        </div>
        <span className="card-count">{list.status === 'ready' ? `${count}건` : ''}</span>
      </div>

      {list.status === 'loading' && <p className="side-empty">불러오는 중…</p>}
      {list.status === 'error' && (
        <div className="state-box">
          <p className="state-title">북마크를 불러오지 못했어요</p>
          <p className="state-desc">{list.error}</p>
          <button type="button" className="btn btn-outline" onClick={list.reload}>다시 시도</button>
        </div>
      )}
      {list.status === 'ready' && list.items.length === 0 && (
        <div className="state-box">
          <span className="state-icon"><StarIcon width={26} height={26} /></span>
          <p className="state-title">아직 북마크한 공지가 없어요</p>
          <p className="state-desc">공지 옆의 별을 누르면 여기에 모아 둘 수 있어요.</p>
          <Link to="/" className="btn btn-primary">공지 보러 가기</Link>
        </div>
      )}
      {list.status === 'ready' && list.items.length > 0 && (
        <>
          <ul className="notice-items">
            {list.items.map((n) => (
              <NoticeCard key={n.id} notice={n} extra={`${formatKstShort(n.savedAt).split(' ')[0]} 저장`} />
            ))}
          </ul>
          {list.hasMore && (
            <button type="button" className="more-btn" onClick={list.loadMore} disabled={list.more === 'loading'}>
              {list.more === 'loading' ? '불러오는 중…' : <>더 보기 <span className="more-count">{list.items.length} / {list.total}</span><ChevronDown width={18} height={18} /></>}
            </button>
          )}
        </>
      )}
    </section>
  );
}

// 마이페이지: 계정 정보·로그아웃·북마크. 구독(F-04)·관심 키워드(F-09)는 다음 단계에서 추가.
export default function MyPage() {
  const { status, me, logout } = useAuth();
  const [busy, setBusy] = useState(false);

  if (status === 'loading') return <main className="page narrow" aria-busy="true" />;
  // 로그아웃 직후에는 홈으로, 처음부터 비로그인이면 로그인 화면으로
  if (status === 'guest') return busy ? <Navigate to="/" replace /> : <Navigate to="/login" replace state={{ from: '/me' }} />;

  async function onLogout() {
    setBusy(true);
    await logout().catch(() => {});
  }

  return (
    <main className="page mypage">
      <nav className="breadcrumb hide-mobile" aria-label="위치"><Link to="/">홈</Link> › 마이페이지</nav>
      <div className="my-head">
        <h1 className="hide-mobile">마이페이지</h1>
        <div className="my-account">
          <span className="my-avatar"><UserIcon width={26} height={26} /></span>
          <div>
            <p className="my-name">{me.username}</p>
            <p className="my-joined">가입 {formatDate(new Date(me.createdAt).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }))}</p>
          </div>
          <button type="button" className="btn btn-text my-logout" onClick={onLogout} disabled={busy}>
            {busy ? '로그아웃 중…' : '로그아웃'}
          </button>
        </div>
      </div>
      <BookmarkSection />
    </main>
  );
}
