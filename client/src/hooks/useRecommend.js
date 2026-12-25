import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchRecommend } from '../services/api';

// F-10 추천 조회. 키워드·구독이 바뀌면(deps) 다시 불러온다(F-09 "키워드 변경 후 추천 재호출", F-04 구독 변경).
// 마지막 결과를 조건별로 기억해 두었다가 홈에 다시 들어오면 바로 보여주고, 뒤에서 새로 받아 바꾼다
// (북마크하면 추천에서 빠지므로 들어올 때마다 다시 받는다).
const cache = new Map();

export function useRecommend({ scope, enabled, deps }) {
  const depKey = JSON.stringify([scope, deps]);
  const [state, setState] = useState(() => {
    const hit = cache.get(depKey);
    return hit ? { status: 'ready', data: hit, error: null } : { status: 'loading', data: null, error: null };
  });
  const ctrl = useRef(null);

  const load = useCallback(() => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    const hit = cache.get(depKey);
    setState((s) => {
      const data = hit ?? s.data;
      return { status: data ? 'refreshing' : 'loading', data, error: null };
    });
    fetchRecommend(scope, { signal: c.signal })
      .then((data) => {
        cache.set(depKey, data);
        setState({ status: 'ready', data, error: null });
      })
      .catch((e) => {
        if (e.name !== 'AbortError') setState({ status: 'error', data: null, error: e.message });
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [depKey]);

  useEffect(() => {
    if (!enabled) return;
    load();
    return () => ctrl.current?.abort();
  }, [enabled, load]);

  return { ...state, reload: load };
}
