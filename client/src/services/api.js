// 서버 API 호출. 모든 요청은 같은 출처의 /api (개발 중에는 Vite 프록시)로 간다.
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(path, { signal } = {}) {
  let res;
  try {
    res = await fetch(path, { signal, credentials: 'same-origin', headers: { Accept: 'application/json' } });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError(0, '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
  let body = null;
  try {
    body = await res.json();
  } catch {
    /* JSON이 아닌 응답 */
  }
  if (!res.ok) throw new ApiError(res.status, body?.error || '요청을 처리하지 못했어요.');
  return body;
}

export function fetchNotices({ q, sources, period, page = 1 }, opts) {
  const p = new URLSearchParams();
  if (q) p.set('q', q);
  if (sources?.length) p.set('sources', sources.join(','));
  if (period) p.set('period', period);
  if (page > 1) p.set('page', String(page));
  return request(`/api/notices?${p}`, opts);
}

export const fetchNotice = (id, opts) => request(`/api/notices/${encodeURIComponent(id)}`, opts);
export const fetchSources = (opts) => request('/api/sources', opts);
