import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchNotices } from '../services/api';

// 검색 조건별로 불러온 목록(더 보기 포함)과 스크롤 위치를 기억해 두었다가,
// 상세에서 돌아오면 그대로 복원한다(spec 5장). 새로고침하면 비워진다.
const cache = new Map();
export const saveScroll = (key, y) => {
  const hit = cache.get(key);
  if (hit) hit.scrollY = y;
};

const EMPTY = { items: [], total: 0, page: 0, hasMore: false };

export function useNoticeList(params) {
  const key = JSON.stringify(params);
  const [state, setState] = useState(() => initial(key));
  const loadCtrl = useRef(null);

  function initial(k) {
    const hit = cache.get(k);
    return hit ? { ...hit, status: 'ready', error: null, moreStatus: 'idle', restoredFrom: k } : { ...EMPTY, status: 'loading', error: null, moreStatus: 'idle' };
  }

  // 조건이 바뀌면 1페이지부터 다시. 이전 요청은 취소해서 늦게 온 응답이 덮어쓰지 않게 한다.
  const reload = useCallback(() => {
    loadCtrl.current?.abort();
    const ctrl = new AbortController();
    loadCtrl.current = ctrl;
    setState({ ...EMPTY, status: 'loading', error: null, moreStatus: 'idle' });
    fetchNotices({ ...params, page: 1 }, { signal: ctrl.signal })
      .then((r) => {
        const next = { items: r.items, total: r.total, page: r.page, hasMore: r.hasMore };
        cache.set(key, { ...next, scrollY: 0 });
        setState({ ...next, status: 'ready', error: null, moreStatus: 'idle' });
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setState((s) => ({ ...s, status: 'error', error: e.message }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (cache.has(key)) {
      setState(initial(key));
    } else {
      reload();
    }
    return () => loadCtrl.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const loadMore = useCallback(() => {
    if (state.moreStatus === 'loading' || !state.hasMore) return;
    const ctrl = new AbortController();
    loadCtrl.current = ctrl;
    setState((s) => ({ ...s, moreStatus: 'loading' }));
    fetchNotices({ ...params, page: state.page + 1 }, { signal: ctrl.signal })
      .then((r) => {
        setState((s) => {
          const seen = new Set(s.items.map((n) => n.id));
          const items = [...s.items, ...r.items.filter((n) => !seen.has(n.id))];
          const next = { items, total: r.total, page: r.page, hasMore: r.hasMore };
          cache.set(key, { ...next, scrollY: cache.get(key)?.scrollY ?? 0 });
          return { ...s, ...next, moreStatus: 'idle' };
        });
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setState((s) => ({ ...s, moreStatus: 'error' }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, state.page, state.hasMore, state.moreStatus]);

  const restoreY = state.restoredFrom === key ? cache.get(key)?.scrollY ?? 0 : 0;
  return { ...state, key, reload, loadMore, restoreY };
}
