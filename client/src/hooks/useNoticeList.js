import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchNotices } from '../services/api';

// 검색 조건별로 불러온 목록(더 보기 포함)과 스크롤 위치를 기억해 두었다가,
// 상세에서 돌아오면 그대로 복원한다(spec 5장). 새로고침하면 비워진다.
const cache = new Map();
// 로그인·로그아웃하면 북마크 표시가 달라지므로 기억해 둔 목록을 비운다
export const clearNoticeCache = () => cache.clear();
export const saveScroll = (key, y) => {
  const hit = cache.get(key);
  if (hit) hit.scrollY = y;
};

const EMPTY = { items: [], total: 0, page: 0, hasMore: false, subscriptionsEmpty: false };
// appendedFrom: 더 보기로 새로 붙은 항목의 시작 위치(그 항목들만 살짝 페이드인). 목록을 새로 받으면 null.
const BASE = { error: null, moreStatus: 'idle', refreshing: false, appendedFrom: null };

export function useNoticeList(params, { enabled = true } = {}) {
  const key = JSON.stringify(params);
  // 스크롤 복원은 이 화면에 처음 들어왔을 때(상세에서 돌아온 경우)의 조건에만 적용한다.
  // 필터를 바꿔 예전 조건으로 돌아갔을 때 옛 스크롤 위치로 튀지 않게 하기 위함.
  const mountKey = useRef(key);
  const [state, setState] = useState(() => {
    const hit = cache.get(key);
    return hit ? { ...hit, ...BASE, status: 'ready' } : { ...EMPTY, ...BASE, status: 'loading' };
  });
  const loadCtrl = useRef(null);

  // 조건이 바뀌면 1페이지부터 다시. 이전 요청은 취소해서 늦게 온 응답이 덮어쓰지 않게 한다.
  // 불러오는 동안 이전 목록을 흐리게 남겨 둬서 페이지 높이가 갑자기 줄며 스크롤이 튀지 않게 한다.
  const reload = useCallback(() => {
    loadCtrl.current?.abort();
    const ctrl = new AbortController();
    loadCtrl.current = ctrl;
    setState((s) =>
      s.items.length ? { ...s, ...BASE, status: 'ready', refreshing: true } : { ...EMPTY, ...BASE, status: 'loading' }
    );
    fetchNotices({ ...params, page: 1 }, { signal: ctrl.signal })
      .then((r) => {
        const next = { items: r.items, total: r.total, page: r.page, hasMore: r.hasMore, subscriptionsEmpty: Boolean(r.subscriptionsEmpty) };
        cache.set(key, { ...next, scrollY: 0 });
        setState({ ...next, ...BASE, status: 'ready' });
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setState({ ...EMPTY, ...BASE, status: 'error', error: e.message });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  // enabled가 false인 동안(로그인 상태 확인 중)은 요청하지 않는다 → 기본 탭이 정해진 뒤 한 번만 불러온다
  useEffect(() => {
    if (!enabled) return;
    const hit = cache.get(key);
    if (hit) setState({ ...hit, ...BASE, status: 'ready' });
    else reload();
    return () => loadCtrl.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled]);

  const loadMore = useCallback(() => {
    if (state.moreStatus === 'loading' || state.refreshing || !state.hasMore) return;
    const ctrl = new AbortController();
    loadCtrl.current = ctrl;
    setState((s) => ({ ...s, moreStatus: 'loading' }));
    fetchNotices({ ...params, page: state.page + 1 }, { signal: ctrl.signal })
      .then((r) => {
        setState((s) => {
          const seen = new Set(s.items.map((n) => n.id));
          const items = [...s.items, ...r.items.filter((n) => !seen.has(n.id))];
          const next = { items, total: r.total, page: r.page, hasMore: r.hasMore, subscriptionsEmpty: s.subscriptionsEmpty };
          cache.set(key, { ...next, scrollY: cache.get(key)?.scrollY ?? 0 });
          return { ...s, ...next, moreStatus: 'idle', appendedFrom: s.items.length };
        });
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setState((s) => ({ ...s, moreStatus: 'error' }));
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, state.page, state.hasMore, state.moreStatus, state.refreshing]);

  const restoreY = key === mountKey.current ? cache.get(key)?.scrollY ?? 0 : 0;
  return { ...state, key, reload, loadMore, restoreY };
}
