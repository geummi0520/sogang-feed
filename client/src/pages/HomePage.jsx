import { useLayoutEffect, useMemo, useRef } from 'react';
import { useSearchParams } from 'react-router-dom';
import FilterPanel from '../components/FilterPanel';
import FilterChips from '../components/FilterChips';
import NoticeList from '../components/NoticeList';
import SourceStatus from '../components/SourceStatus';
import { LoginBanner, ReminderSlot, RecommendSlot } from '../components/Placeholders';
import { useSources } from '../hooks/useSources';
import { useNoticeList, saveScroll } from '../hooks/useNoticeList';
import { DEFAULT_PERIOD, PERIODS } from '../utils/format';

// 검색 조건은 URL(?q=&sources=&period=)에 둔다 → 새로고침·공유·뒤로가기에도 유지.
export default function HomePage() {
  const [params, setParams] = useSearchParams();
  const q = (params.get('q') || '').trim();
  const rawPeriod = params.get('period');
  const period = PERIODS.some((p) => p.value === rawPeriod) ? rawPeriod : DEFAULT_PERIOD;
  const sourcesParam = params.get('sources') || '';
  const selected = useMemo(() => sourcesParam.split(',').filter(Boolean), [sourcesParam]);

  const { sources, status: sourcesStatus } = useSources();
  const listParams = useMemo(() => ({ q, sources: selected, period }), [q, selected, period]);
  const list = useNoticeList(listParams);

  function update(fn) {
    const next = new URLSearchParams(params);
    fn(next);
    setParams(next, { replace: true });
  }
  const setSelected = (ids) => update((p) => (ids.length ? p.set('sources', ids.join(',')) : p.delete('sources')));
  const toggle = (id) => setSelected(selected.includes(id) ? selected.filter((s) => s !== id) : [...selected, id]);
  const setPeriod = (v) => update((p) => (v === DEFAULT_PERIOD ? p.delete('period') : p.set('period', v)));

  // 상세에서 돌아왔을 때 스크롤 복원, 떠날 때 위치 저장
  const restored = useRef(null);
  useLayoutEffect(() => {
    if (list.status === 'ready' && list.restoreY && restored.current !== list.key) {
      restored.current = list.key;
      window.scrollTo(0, list.restoreY);
    }
  }, [list.status, list.key, list.restoreY]);
  useLayoutEffect(() => {
    const k = list.key;
    return () => saveScroll(k, window.scrollY);
  }, [list.key]);

  const filterProps = { sources, selected, onToggle: toggle, onClear: () => setSelected([]), period, onPeriod: setPeriod };

  return (
    <main className="page home">
      <div className="home-left">
        <FilterPanel {...filterProps} />
      </div>
      <div className="home-main">
        {/* 검색 중에는 안내·리마인더를 숨기고 결과를 먼저 보여준다(spec 5장) */}
        {!q && <LoginBanner />}
        {!q && <ReminderSlot />}
        <FilterChips {...filterProps} />
        <NoticeList list={list} query={q} period={period} onAllPeriod={() => setPeriod('all')} />
      </div>
      <div className="home-right">
        {!q && <RecommendSlot />}
        <SourceStatus sources={sources} status={sourcesStatus} />
      </div>
    </main>
  );
}
