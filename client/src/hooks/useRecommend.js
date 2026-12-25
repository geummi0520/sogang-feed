import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchRecommend } from '../services/api';

// F-10 추천 조회. 키워드·구독이 바뀌면(deps) 다시 불러온다(F-09 "키워드 변경 후 추천 재호출", F-04 구독 변경).
// 홈에 들어올 때마다 새로 받는다(북마크하면 추천에서 빠지므로 캐시하지 않음).
export function useRecommend({ scope, enabled, deps }) {
  const [state, setState] = useState({ status: 'loading', data: null, error: null });
  const ctrl = useRef(null);
  const depKey = JSON.stringify([scope, deps]);

  const load = useCallback(() => {
    ctrl.current?.abort();
    const c = new AbortController();
    ctrl.current = c;
    setState((s) => ({ ...s, status: s.data ? 'refreshing' : 'loading', error: null }));
    fetchRecommend(scope, { signal: c.signal })
      .then((data) => setState({ status: 'ready', data, error: null }))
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
