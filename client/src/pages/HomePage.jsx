import { useEffect, useLayoutEffect, useMemo, useRef } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import FilterPanel from '../components/FilterPanel';
import FilterChips from '../components/FilterChips';
import NoticeList from '../components/NoticeList';
import SourceStatus from '../components/SourceStatus';
import ScrollTopButton from '../components/ScrollTopButton';
import { LoginBanner, ReminderSlot, RecommendSlot } from '../components/Placeholders';
import { useSources } from '../hooks/useSources';
import { useAuth } from '../context/AuthContext';
import { useNoticeList, saveScroll } from '../hooks/useNoticeList';
import { useRecommend } from '../hooks/useRecommend';
import RecommendList from '../components/RecommendList';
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
  // 탭: 내 피드(F-04, 로그인 기본) / 추천(F-10, ?feed=recommend) / 전체 공지(?feed=all). 비로그인은 전체 공지만.
  // 검색 중에는 검색 결과가 우선이라 추천 탭 대신 전체 검색을 보여준다.
  // 로그인 상태를 확인하는 동안은 목록을 요청하지 않는다(전체 → 내 피드로 두 번 불러오며 깜빡이지 않게).
  const rawFeed = params.get('feed');
  const tab = authStatus === 'guest' || rawFeed === 'all' ? 'all' : rawFeed === 'recommend' ? (q ? 'all' : 'recommend') : 'subscribed';
  const feed = tab === 'recommend' ? 'subscribed' : tab; // 목록 API용(추천 탭에서는 요청하지 않음)
  const listParams = useMemo(() => ({ q, sources: selected, period, feed }), [q, selected, period, feed]);
  const list = useNoticeList(listParams, { enabled: authStatus !== 'loading' && tab !== 'recommend' });

  // 추천: 범위(?scope=subscribed)·관심 키워드·구독이 바뀌면 다시 불러온다
  const scope = params.get('scope') === 'subscribed' ? 'subscribed' : 'all';
  const rec = useRecommend({
    scope,
    enabled: authStatus === 'user',
    deps: [me?.keywords ?? [], me?.subscriptions ?? []],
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
    if (v === tab || (v !== 'all' && authStatus !== 'user')) return;
    update((p) => {
      if (v === 'recommend') p.set('feed', 'recommend');
      else if (v === 'subscribed') {
        p.delete('feed');
        // 구독하지 않은 게시판이 선택돼 있으면 빼서 빈 결과가 되지 않게
        const keep = selected.filter((id) => me?.subscriptions.includes(id));
        if (keep.length) p.set('sources', keep.join(','));
        else p.delete('sources');
      } else p.set('feed', 'all');
    });
    scrollToTop();
  };
  const setScope = (v) => update((p) => (v === 'subscribed' ? p.set('scope', 'subscribed') : p.delete('scope')));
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

  const tabProps = { feed: tab, onFeed: setFeed, loggedIn: authStatus === 'user', searching: Boolean(q) };

  return (
    <main className="page home">
      <div className="home-left">
        <FilterPanel {...panelProps} disabled={tab === 'recommend'} />
      </div>
      <div className="home-main">
        {/* 검색 중에는 안내·리마인더를 숨기고 결과를 먼저 보여준다(spec 5장) */}
        {!q && authStatus === 'guest' && <LoginBanner />}
        {!q && authStatus === 'user' && <ReminderSlot />}
        {tab === 'recommend' ? (
          <RecommendList ref={listRef} rec={rec} scope={scope} onScope={setScope} tabs={tabProps} />
        ) : (
          <>
            <FilterChips {...chipProps} />
            <NoticeList ref={listRef} list={list} query={q} period={period} onAllPeriod={() => setPeriod('all')} tabs={tabProps} />
          </>
        )}
      </div>
      <div className="home-right">
        {!q && tab !== 'recommend' && <RecommendSlot loggedIn={authStatus === 'user'} rec={rec} onMore={() => setFeed('recommend')} />}
        <SourceStatus sources={sources} status={sourcesStatus} />
      </div>
      <ScrollTopButton targetRef={listRef} />
    </main>
  );
}
