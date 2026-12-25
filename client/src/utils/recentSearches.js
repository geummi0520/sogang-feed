// 최근 검색어: 서버(DB)가 아니라 이 브라우저의 localStorage에만 저장한다. 최신순, 중복 없이 최대 8개.
const KEY = 'sf.recentSearches';
const MAX = 8;

export function loadRecent() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '[]');
    return Array.isArray(v) ? v.filter((x) => typeof x === 'string').slice(0, MAX) : [];
  } catch {
    return [];
  }
}

function save(list) {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    // 저장 공간이 없거나 막힌 경우(사파리 개인정보 보호 모드 등)는 조용히 무시
  }
  return list;
}

export function addRecent(q) {
  const word = q.trim();
  if (!word) return loadRecent();
  return save([word, ...loadRecent().filter((x) => x !== word)].slice(0, MAX));
}

export function removeRecent(q) {
  return save(loadRecent().filter((x) => x !== q));
}

export function clearRecent() {
  return save([]);
}
