// 제목을 강조 구간으로 나눈다(HTML 문자열을 만들지 않고 React 텍스트 조각으로 렌더링하기 위함).
// terms: [{ text, kind }] — kind는 'search'(검색어) 또는 'keyword'(관심 키워드). 대소문자 무시.
// 겹치면 긴 단어가 먼저, 같은 길이면 검색어가 먼저 잡힌다.
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export function splitHighlights(text, terms) {
  const list = terms
    .map((t) => ({ ...t, text: t.text?.trim() ?? '' }))
    .filter((t) => t.text)
    .sort((a, b) => b.text.length - a.text.length || (a.kind === 'search' ? -1 : 1));
  if (!text || list.length === 0) return [{ text, kind: null }];

  const kindOf = new Map();
  for (const t of list) if (!kindOf.has(t.text.toLowerCase())) kindOf.set(t.text.toLowerCase(), t.kind);
  const re = new RegExp(list.map((t) => escape(t.text)).join('|'), 'gi');

  const out = [];
  let last = 0;
  for (const m of text.matchAll(re)) {
    if (m.index > last) out.push({ text: text.slice(last, m.index), kind: null });
    out.push({ text: m[0], kind: kindOf.get(m[0].toLowerCase()) ?? 'keyword' });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ text: text.slice(last), kind: null });
  return out;
}
