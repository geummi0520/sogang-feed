// 추천 이유(F-10): API의 reasons 중 가장 중요한 1개만 짧게 보여준다(reasons·breakdown 응답은 그대로).
// 우선순위: 제목 키워드 > 제목 관련어 > 북마크 태그 > 본문 키워드 > 본문 관련어 > 구독
const RULES = [
  [/^제목에 관심 키워드 (.+) 포함$/, (m) => `${m[1]} 키워드와 일치`],
  [/^('[^']+' 관련 키워드 '[^']+' 포함)$/, (m) => m[1]],
  [/^북마크와 (.+) 태그 일치$/, (m) => `북마크와 ${m[1]} 태그 일치`],
  [/^본문에 관심 키워드 (.+) 포함$/, (m) => `본문에 ${m[1]} 키워드 포함`],
  [/^(본문에 '[^']+' 관련 키워드 '[^']+' 포함)$/, (m) => m[1]],
  [/^구독 중인 게시판의 공지$/, () => '구독한 게시판의 새 글'],
];

export function topReason(reasons) {
  for (const [re, fmt] of RULES) {
    for (const r of reasons || []) {
      const m = r.match(re);
      if (m) return fmt(m);
    }
  }
  return null;
}
