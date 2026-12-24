import { useEffect, useState } from 'react';
import { fetchSources } from '../services/api';
import { sortSources } from '../utils/sourceMeta';

// 출처 목록은 화면 사이에서 공유(한 번만 요청). 실패하면 다음 마운트 때 다시 시도.
let cached = null;
let pending = null;

export function useSources() {
  const [state, setState] = useState(() =>
    cached ? { sources: cached, status: 'ready' } : { sources: [], status: 'loading' }
  );

  useEffect(() => {
    if (cached) return;
    let alive = true;
    pending ??= fetchSources()
      .then((r) => (cached = sortSources(r.items)))
      .finally(() => (pending = null));
    pending
      .then((sources) => alive && setState({ sources, status: 'ready' }))
      .catch(() => alive && setState({ sources: [], status: 'error' }));
    return () => {
      alive = false;
    };
  }, []);

  return state;
}
