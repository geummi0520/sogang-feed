import { useAuth } from '../context/AuthContext';
import { splitHighlights } from '../utils/highlight';

// 제목 강조: 검색어(노란 배경)와 내 관심 키워드(F-09, 빨간 글자). dangerouslySetInnerHTML 없이 텍스트 조각으로만 렌더링.
export default function Highlight({ text, query }) {
  const { me } = useAuth();
  const terms = [
    ...(query ? [{ text: query, kind: 'search' }] : []),
    ...(me?.keywords ?? []).map((k) => ({ text: k, kind: 'keyword' })),
  ];
  return splitHighlights(text, terms).map((seg, i) =>
    seg.kind ? (
      <mark key={i} className={`hl-${seg.kind}`}>{seg.text}</mark>
    ) : (
      seg.text
    )
  );
}
