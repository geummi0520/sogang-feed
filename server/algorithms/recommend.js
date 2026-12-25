// F-10 개인화 추천 점수 계산 (DB 접근 없음 → 입력만 바꿔 단위 테스트 가능)
// Score = 0.60K + 0.20B + 0.15R + 0.05C  (spec.md F-10)
// 빠진 요소(키워드 없음 → K, 비교할 북마크 태그 없음 → B)는 가중치에서 빼고 남은 가중치 합으로 나눠 0~1로 정규화.
const { DAY_MS } = require('../utils/time');

const WEIGHTS = { keyword: 0.6, bookmark: 0.2, recency: 0.15, subscription: 0.05 };
const TITLE_HIT = 1;
const BODY_HIT = 0.4;
const RECENT_DAYS = 30;
const LIMIT = 5;

const lower = (s) => (s || '').toLowerCase();

// K: 키워드별 점수(제목 일치 1, 제목엔 없고 본문에만 0.4, 없으면 0)를 더하고 1로 제한.
// 키워드는 이미 소문자로 정규화돼 저장됨(F-09). 대소문자 무시 부분 일치.
function keywordScore(notice, keywords) {
  const title = lower(notice.title);
  const body = lower(notice.body);
  const titleHits = [];
  const bodyHits = [];
  let sum = 0;
  for (const k of keywords) {
    if (title.includes(k)) {
      titleHits.push(k);
      sum += TITLE_HIT;
    } else if (body.includes(k)) {
      bodyHits.push(k);
      sum += BODY_HIT;
    }
  }
  return { score: Math.min(1, sum), titleHits, bodyHits };
}

// Jaccard 유사도 |A∩B| / |A∪B|. 교집합이 없으면 0.
function jaccard(a, b) {
  const A = new Set(a);
  const B = new Set(b);
  let inter = 0;
  for (const x of A) if (B.has(x)) inter += 1;
  if (inter === 0) return 0;
  return inter / (A.size + B.size - inter);
}

// B: 후보 공지의 태그(F-13)와 북마크한 공지들의 태그 간 Jaccard 유사도의 최댓값.
// 게시판이 같다는 이유만으로는 점수를 주지 않는다(태그만 비교). shared: 가장 비슷한 북마크와 겹친 태그(추천 이유용)
function bookmarkScore(tags, bookmarkTagSets) {
  let best = { score: 0, shared: [] };
  for (const set of bookmarkTagSets) {
    const s = jaccard(tags, set);
    if (s > best.score) best = { score: s, shared: (tags || []).filter((t) => set.includes(t)) };
  }
  return best;
}

// R: max(0, 1 - 경과 일수/30). 미래 날짜는 1.
function recencyScore(date, now) {
  const days = (now.getTime() - new Date(date).getTime()) / DAY_MS;
  if (days <= 0) return 1;
  return Math.max(0, 1 - days / RECENT_DAYS);
}

// C: 구독한 출처면 1
function subscriptionScore(source, subscriptions) {
  return subscriptions.includes(source) ? 1 : 0;
}

const round = (x) => Math.round(x * 1000) / 1000;
const quote = (list) => list.map((k) => `'${k}'`).join(', ');

// 비교할 수 있는 북마크 태그 집합만 남긴다(태그가 빈 북마크는 비교 불가)
const usableTagSets = (sets) => (sets || []).filter((t) => t && t.length);

// 공지 하나의 점수. ctx: { keywords, bookmarkTagSets, subscriptions, now }
// breakdown의 null은 "계산에서 제외된 요소"(0점과 구분)
function scoreNotice(notice, { keywords = [], bookmarkTagSets = [], subscriptions = [], now = new Date() }) {
  const tagSets = usableTagSets(bookmarkTagSets);
  const parts = {
    keyword: keywords.length ? keywordScore(notice, keywords) : null,
    bookmark: tagSets.length ? bookmarkScore(notice.tags, tagSets) : null,
    recency: recencyScore(notice.date, now),
    subscription: subscriptionScore(notice.source, subscriptions),
  };
  const values = {
    keyword: parts.keyword?.score ?? null,
    bookmark: parts.bookmark?.score ?? null,
    recency: parts.recency,
    subscription: parts.subscription,
  };

  let weighted = 0;
  let activeWeight = 0;
  for (const [k, w] of Object.entries(WEIGHTS)) {
    if (values[k] === null) continue;
    weighted += w * values[k];
    activeWeight += w;
  }
  const score = activeWeight ? weighted / activeWeight : 0;

  const reasons = [];
  if (parts.keyword?.titleHits.length) reasons.push(`제목에 관심 키워드 ${quote(parts.keyword.titleHits)} 포함`);
  if (parts.keyword?.bodyHits.length) reasons.push(`본문에 관심 키워드 ${quote(parts.keyword.bodyHits)} 포함`);
  if (parts.bookmark?.shared.length) reasons.push(`북마크와 ${quote(parts.bookmark.shared)} 태그 일치`);
  if (parts.subscription) reasons.push('구독 중인 게시판의 공지');

  return {
    score,
    // 내용 관련 신호(K 또는 B)가 양수인지: 개인화 추천 후보 조건
    hasContentSignal: (values.keyword ?? 0) > 0 || (values.bookmark ?? 0) > 0,
    breakdown: {
      keyword: values.keyword === null ? null : round(values.keyword),
      bookmark: values.bookmark === null ? null : round(values.bookmark),
      recency: round(values.recency),
      subscription: values.subscription,
    },
    reasons,
  };
}

// 후보 → 상위 추천. candidates: [{ id, title, body, tags, date, source }]
// 북마크한 공지 제외, 내용 신호가 있는 후보만, 점수↓ → 게시일↓ → ID↓. 부족해도 억지로 채우지 않는다.
function recommend(candidates, { keywords = [], bookmarkTagSets = [], subscriptions = [], bookmarkedIds = new Set(), now = new Date(), limit = LIMIT } = {}) {
  const tagSets = usableTagSets(bookmarkTagSets);
  if (keywords.length === 0 && tagSets.length === 0) return []; // 내용 신호 없음 → 호출한 쪽에서 최근 공지로 대체
  return candidates
    .filter((n) => !bookmarkedIds.has(String(n.id)))
    .map((n) => ({ notice: n, ...scoreNotice(n, { keywords, bookmarkTagSets: tagSets, subscriptions, now }) }))
    .filter((r) => r.hasContentSignal)
    .sort(
      (a, b) =>
        b.score - a.score ||
        new Date(b.notice.date) - new Date(a.notice.date) ||
        (String(b.notice.id) > String(a.notice.id) ? 1 : String(b.notice.id) < String(a.notice.id) ? -1 : 0)
    )
    .slice(0, limit)
    .map(({ notice, score, breakdown, reasons }) => ({ notice, score: round(score), breakdown, reasons }));
}

module.exports = { WEIGHTS, RECENT_DAYS, LIMIT, keywordScore, jaccard, bookmarkScore, recencyScore, subscriptionScore, scoreNotice, recommend };
