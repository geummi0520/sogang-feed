import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import FilterPanel from '../components/FilterPanel';
import FilterChips from '../components/FilterChips';
import NoticeList from '../components/NoticeList';
import SourceStatus from '../components/SourceStatus';
import ScrollTopButton from '../components/ScrollTopButton';
import { LoginBanner } from '../components/Placeholders';
import Reminders from '../components/Reminders';
import { useReminders } from '../hooks/useReminders';
import RecommendSide from '../components/RecommendSide';
import { useSources } from '../hooks/useSources';
import { useAuth } from '../context/AuthContext';
import { useNoticeList, saveScroll } from '../hooks/useNoticeList';
import { useBookmarks } from '../context/BookmarkContext';
import { useRecommend } from '../hooks/useRecommend';
import { DEFAULT_PERIOD, PERIODS } from '../utils/format';
import { scrollToElement, scrollToTop } from '../utils/scroll';

// 검색 조건은 URL(?q=&sources=&period=)에 둔다 → 새로고침·공유·뒤로가기에도 유지.
export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const listRef = useRef(null);
  const q = (params.get('q') || '').trim();
  const rawPeriod = params.get('period');
  const period = PERIODS.some((p) => p.value === rawPeriod) ? rawPeriod : DEFAULT_PERIOD;
  const sourcesParam = params.get('sources') || '';
  const selected = useMemo(() => sourcesParam.split(',').filter(Boolean), [sourcesParam]);

  const { sources, status: sourcesStatus } = useSources();
  const { status: authStatus, me } = useAuth();
  // 탭: 내 피드(F-04, 로그인 기본) / 전체 공지(?feed=all). 비로그인은 전체 공지만.
  // 추천(F-10)은 목록 탭이 아니라 데스크톱 오른쪽 열·모바일 필터 위 카드로 보여준다.
  // 로그인 상태를 확인하는 동안은 목록을 요청하지 않는다(전체 → 내 피드로 두 번 불러오며 깜빡이지 않게).
  const rawFeed = params.get('feed');
  const feed = authStatus === 'guest' || rawFeed === 'all' ? 'all' : 'subscribed';
  const listParams = useMemo(() => ({ q, sources: selected, period, feed }), [q, selected, period, feed]);
  const list = useNoticeList(listParams, { enabled: authStatus !== 'loading' });

  // 추천: 항상 전체 게시판 기준(scope=all). 관심 키워드·구독이 바뀌면 다시 불러온다
  const { notify, bookmarkVersion } = useBookmarks();
  // 리마인더(F-08): 홈에 들어올 때마다 새로 조회
  const reminders = useReminders({
    username: me?.username ?? null,
    enabled: authStatus === 'user',
    onError: (e) => notify('error', e.message),
  });

  const rec = useRecommend({
    scope: 'all',
    enabled: authStatus === 'user',
    deps: [me?.username ?? '', me?.keywords ?? [], me?.subscriptions ?? [], bookmarkVersion],
  });

  function update(fn) {
    const next = new URLSearchParams(params);
    fn(next);
    setParams(next, { replace: true });
  }
  const setSelected = (ids) => update((p) => (ids.length ? p.set('sources', ids.join(',')) : p.delete('sources')));
  const toggle = (id) => setSelected(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  const setPeriod = (v) => update((p) => (v === DEFAULT_PERIOD ? p.delete('period') : p.set('period', v)));
  const setFeed = (v) => {
    if (v === feed || (v === 'subscribed' && authStatus !== 'user')) return;
    update((p) => {
      if (v === 'subscribed') {
        p.delete('feed');
        // 구독하지 않은 게시판이 선택돼 있으면 빼서 빈 결과가 되지 않게
        const keep = selected.filter((id) => me?.subscriptions.includes(id));
        if (keep.length) p.set('sources', keep.join(','));
        else p.delete('sources');
      } else p.set('feed', 'all');
    });
    scrollToTop();
  };
  // 내 피드에서는 구독한 게시판만 필터로 보여준다
  const filterSources = feed === 'subscribed' && me ? sources.filter((s) => me.subscriptions.includes(s.id)) : sources;

  // 상세에서 돌아왔을 때 스크롤 복원(처음 들어올 때 한 번만), 화면을 떠날 때 위치 저장
  const restored = useRef(false);
  useLayoutEffect(() => {
    if (!restored.current && list.status === 'ready' && !list.refreshing) {
      restored.current = true;
      if (location.state?.fresh) {
        window.scrollTo(0, 0);
        // 표시를 지워 둔다(남아 있으면 나중에 상세에서 돌아올 때 복원 대신 맨 위로 가 버림)
        navigate(location.pathname + location.search, { replace: true, state: null });
      } else if (list.restoreY) window.scrollTo(0, list.restoreY);
    }
  }, [list.status, list.refreshing, list.restoreY, location, navigate]);
  const keyRef = useRef(list.key);
  keyRef.current = list.key;
  useLayoutEffect(() => () => saveScroll(keyRef.current, window.scrollY), []);

  const filterProps = { sources: filterSources, selected, onToggle: toggle, onClear: () => setSelected([]), period, onPeriod: setPeriod };
  // 조건을 바꾸면 새 목록을 처음부터 보이게 스크롤을 옮긴다.
  // 데스크톱 좌측 필터: 페이지 맨 위로 / 모바일 칩: 칩 바로 아래 목록 시작 위치로(칩이 목록 바로 위라 맨 위까지 갈 필요 없음)
  const toList = () => scrollToElement(listRef.current);
  const withScroll = (fn, scroll) => (...args) => { fn(...args); scroll(); };
  const panelProps = {
    ...filterProps,
    onToggle: withScroll(toggle, scrollToTop),
    onClear: withScroll(() => setSelected([]), scrollToTop),
    onPeriod: withScroll(setPeriod, scrollToTop),
  };
  const chipProps = {
    ...filterProps,
    onToggle: withScroll(toggle, toList),
    onClear: withScroll(() => setSelected([]), toList),
    onPeriod: withScroll(setPeriod, toList),
  };

  // 검색어가 바뀌면 결과 처음부터(첫 진입 제외)
  const prevQ = useRef(q);
  useEffect(() => {
    if (prevQ.current !== q) {
      prevQ.current = q;
      scrollToTop();
    }
  }, [q]);

  const tabProps = { feed, onFeed: setFeed, loggedIn: authStatus === 'user', searching: Boolean(q) };

  return (
    <main className="page home">
      <div className="home-left">
        <FilterPanel {...panelProps} />
      </div>
      <div className="home-main">
        {/* 검색 중에는 안내·리마인더를 숨기고 결과를 먼저 보여준다(spec 5장) */}
        {!q && authStatus === 'guest' && <LoginBanner />}
        {!q && authStatus === 'user' && <Reminders items={reminders.items} onDismiss={reminders.dismiss} />}
        {/* 모바일·태블릿: 시안처럼 필터 위에 가로로 넘기는 추천 카드(데스크톱은 오른쪽 열) */}
        {!q && authStatus === 'user' && <RecommendSide me={me} rec={rec} variant="strip" />}
        <FilterChips {...chipProps} />
        <NoticeList ref={listRef} list={list} query={q} period={period} onAllPeriod={() => setPeriod('all')} tabs={tabProps} />
      </div>
      <div className="home-right">
        {!q && authStatus !== 'loading' && <RecommendSide me={authStatus === 'user' ? me : null} rec={rec} />}
        <SourceStatus sources={sources} status={sourcesStatus} />
      </div>
      <ScrollTopButton targetRef={listRef} />
    </main>
  );
}
