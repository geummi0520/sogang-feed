// 검색어와 일치하는 부분을 <mark>로 강조(대소문자 무시, 특수문자는 글자 그대로).
const escape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export default function Highlight({ text, query }) {
  const q = query?.trim();
  if (!q) return text;
  const parts = text.split(new RegExp(`(${escape(q)})`, 'gi'));
  return parts.map((p, i) => (i % 2 === 1 ? <mark key={i}>{p}</mark> : p));
}
