// 서버 API 호출. 모든 요청은 같은 출처의 /api (개발 중에는 Vite 프록시)로 간다.
export class ApiError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

async function request(path, { signal, method = 'GET', body } = {}) {
  let res;
  const headers = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  try {
    res = await fetch(path, { signal, method, headers, credentials: 'same-origin', body: body === undefined ? undefined : JSON.stringify(body) });
  } catch (e) {
    if (e.name === 'AbortError') throw e;
    throw new ApiError(0, '서버에 연결하지 못했어요. 잠시 후 다시 시도해 주세요.');
  }
  let data = null;
  if (res.status === 204) return null;
  try {
    data = await res.json();
  } catch {
    /* JSON이 아닌 응답 */
  }
  if (!res.ok) throw new ApiError(res.status, data?.error || '요청을 처리하지 못했어요.');
  return data;
}

export function fetchNotices({ q, sources, period, page = 1, feed }, opts) {
  const p = new URLSearchParams();
  if (feed === 'subscribed') p.set('feed', 'subscribed');
  if (q) p.set('q', q);
  if (sources?.length) p.set('sources', sources.join(','));
  if (period) p.set('period', period);
  if (page > 1) p.set('page', String(page));
  return request(`/api/notices?${p}`, opts);
}

export const fetchNotice = (id, opts) => request(`/api/notices/${encodeURIComponent(id)}`, opts);
export const fetchSources = (opts) => request('/api/sources', opts);

// F-03 인증
export const fetchMe = (opts) => request('/api/me', opts);
export const signup = (username, password) => request('/api/auth/signup', { method: 'POST', body: { username, password } });
export const login = (username, password, remember = false) => request('/api/auth/login', { method: 'POST', body: { username, password, remember } });
export const checkUsername = (username) => request(`/api/auth/username-check?username=${encodeURIComponent(username)}`);
export const logout = () => request('/api/auth/logout', { method: 'POST' });

// F-07 북마크
export const addBookmark = (id) => request(`/api/me/bookmarks/${encodeURIComponent(id)}`, { method: 'POST' });
export const removeBookmark = (id) => request(`/api/me/bookmarks/${encodeURIComponent(id)}`, { method: 'DELETE' });
export const fetchBookmarks = (page = 1, opts) => request(`/api/me/bookmarks?page=${page}`, opts);
export const recordView = (id) => request(`/api/notices/${encodeURIComponent(id)}/view`, { method: 'POST' });

// F-04 구독
export const putSubscriptions = (sources) => request('/api/me/subscriptions', { method: 'PUT', body: { sources } });

// F-09 관심 키워드
export const putKeywords = (keywords) => request('/api/me/keywords', { method: 'PUT', body: { keywords } });

// F-10 맞춤 추천(최대 5개) 또는 최근 공지 대체 목록
export const fetchRecommend = (scope = 'all', opts) =>
  request(`/api/recommend${scope === 'subscribed' ? '?scope=subscribed' : ''}`, opts);

// F-08 북마크 리마인더
export const fetchReminders = (opts) => request('/api/reminders', opts);
export const dismissReminder = (noticeId) => request(`/api/reminders/${noticeId}/dismiss`, { method: 'POST' });
