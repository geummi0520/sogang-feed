// F-10 개인화 추천 점수 계산 (DB 접근 없음 → 입력만 바꿔 단위 테스트 가능)
// Score = 0.60K + 0.20B + 0.15R + 0.05C  (spec.md F-10)
// 빠진 요소(키워드 없음 → K, 비교할 북마크 태그 없음 → B)는 가중치에서 빼고 남은 가중치 합으로 나눠 0~1로 정규화.
const { DAY_MS } = require('../utils/time');
const { TAG_RULES } = require('./tagger');

const WEIGHTS = { keyword: 0.6, bookmark: 0.2, recency: 0.15, subscription: 0.05 };
const TITLE_HIT = 1;
const TITLE_RELATED = 0.6; // 강한 관련어
const BODY_HIT = 0.4;
const TITLE_WEAK = 0.3; // 약한 관련어(제목에서만 인정)
const BODY_RELATED = 0.2; // 본문 강한 관련어. 본문 약한 관련어는 0
const RECENT_DAYS = 30;
const LIMIT = 5;

const lower = (s) => (s || '').normalize('NFC').trim().toLowerCase();

// 관련어 확장: 키워드가 F-13 태그 사전의 단어(또는 태그 이름)와 같으면, 같은 태그의 다른 단어를 관련어로 본다.
// 예) '취업' → 채용·인턴·직무… / 사전에 없는 키워드는 관련어 없음
// 태그 사전(F-13) 자체는 그대로 두고, 추천 K에서만 아래 두 목록으로 확장 범위를 좁힌다.
// - 약한 관련어: 다른 뜻으로도 자주 쓰여 오탐이 많은 단어. 제목 0.3, 본문 0. 키워드 자체가 약한 단어면 확장하지 않음
// - 확장 제외: 등록금(장학 공지 제목에 주로 나옴)은 관련어로도, 확장 출발점으로도 쓰지 않음.
//   학사(고촌학사·대학사업단 등 부분 일치)는 관련어로만 쓰지 않음('학사' 키워드는 태그 이름으로 확장 가능)
//   둘 다 직접 키워드로 넣으면 직접 일치는 그대로 인정
const WEAK_WORDS = new Set(['교육생', '양성과정', '패널', '어워즈', '연구원', '이벤트', '근로학생', 'fair']);
const NO_EXPAND = new Set(['등록금']); // 출발점·관련어 모두 제외
const NOT_RELATED = new Set(['등록금', '학사']); // 관련어로 쓰지 않음
const TAG_WORDS = Object.entries(TAG_RULES).map(([tag, words]) => [tag, [...new Set(words.map(lower))]]);
function relatedWords(keyword) {
  const k = lower(keyword);
  if (WEAK_WORDS.has(k) || NO_EXPAND.has(k)) return [];
  const out = new Set();
  for (const [tag, words] of TAG_WORDS) {
    if (lower(tag) === k || words.includes(k)) for (const w of words) if (w !== k && !NOT_RELATED.has(w)) out.add(w);
  }
  return [...out];
}

// 영어·숫자로만 된 단어는 단어 단위로 맞춘다(job ≠ jobless, fair ≠ affair). 끝의 s 하나는 허용(jobs).
// 한글 바로 옆은 경계로 본다(AI중심대학 → ai 일치). 그 밖의 단어는 부분 일치.
const ASCII_WORD = /^[a-z0-9]+$/;
const wordRe = new Map();
function contains(text, word) {
  if (!ASCII_WORD.test(word)) return text.includes(word);
  if (!wordRe.has(word)) wordRe.set(word, new RegExp(`(?<![a-z0-9])${word}s?(?![a-z0-9])`));
  return wordRe.get(word).test(text);
}

// 걸린 관련어 중 점수가 가장 높은 것 하나. 같은 점수면 긴 단어(채용연계 > 채용)
function bestRelated(text, related, strongScore, weakScore) {
  let best = null;
  for (const w of related) {
    const score = WEAK_WORDS.has(w) ? weakScore : strongScore;
    if (score <= 0 || !contains(text, w)) continue;
    if (!best || score > best.score || (score === best.score && w.length > best.word.length)) best = { word: w, score, weak: WEAK_WORDS.has(w) };
  }
  return best;
}

// K: 키워드마다 가장 높은 경우 하나만 점수로 친다
//   제목 직접 1 > 제목 강한 관련어 0.6 > 본문 직접 0.4 > 제목 약한 관련어 0.3 > 본문 강한 관련어 0.2 > 없음 0
// 키워드별 점수를 더하고 1로 제한(K = min(1, 합)). 키워드는 소문자로 정규화돼 저장됨(F-09). 대소문자 무시.
function keywordScore(notice, keywords) {
  const title = lower(notice.title);
  const body = lower(notice.body);
  const titleHits = [];
  const titleRelated = []; // [{ keyword, word, weak }]
  const bodyHits = [];
  const bodyRelated = [];
  let sum = 0;
  for (const k of keywords) {
    const keyword = lower(k);
    if (!keyword) continue;
    if (contains(title, keyword)) {
      titleHits.push(keyword);
      sum += TITLE_HIT;
      continue;
    }
    const related = relatedWords(keyword);
    const options = [];
    const t = bestRelated(title, related, TITLE_RELATED, TITLE_WEAK);
    if (t) options.push({ score: t.score, add: () => titleRelated.push({ keyword, word: t.word, weak: t.weak }) });
    if (contains(body, keyword)) options.push({ score: BODY_HIT, add: () => bodyHits.push(keyword) });
    const b = bestRelated(body, related, BODY_RELATED, 0);
    if (b) options.push({ score: b.score, add: () => bodyRelated.push({ keyword, word: b.word, weak: false }) });
    if (!options.length) continue;
    const best = options.reduce((x, y) => (y.score > x.score ? y : x));
    best.add();
    sum += best.score;
  }
  return { score: Math.min(1, sum), titleHits, titleRelated, bodyHits, bodyRelated };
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

  // 이유는 중요한 순서로: 제목 키워드 > 제목 강한 관련어 > 북마크 태그 > 본문 키워드 > 제목 약한 관련어 > 본문 관련어 > 구독
  // (화면은 맨 앞 1개만 보여준다)
  const ranked = [];
  if (parts.keyword?.titleHits.length) ranked.push([0, `제목에 관심 키워드 ${quote(parts.keyword.titleHits)} 포함`]);
  for (const r of parts.keyword?.titleRelated ?? []) ranked.push([r.weak ? 4 : 1, `'${r.keyword}' 관련 키워드 '${r.word}' 포함`]);
  if (parts.bookmark?.shared.length) ranked.push([2, `북마크와 ${quote(parts.bookmark.shared)} 태그 일치`]);
  if (parts.keyword?.bodyHits.length) ranked.push([3, `본문에 관심 키워드 ${quote(parts.keyword.bodyHits)} 포함`]);
  for (const r of parts.keyword?.bodyRelated ?? []) ranked.push([5, `본문에 '${r.keyword}' 관련 키워드 '${r.word}' 포함`]);
  if (parts.subscription) ranked.push([6, '구독 중인 게시판의 공지']);
  const reasons = ranked.sort((x, y) => x[0] - y[0]).map(([, text]) => text);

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
// 마감(deadline)이 지난 공지는 추천하지 않는다(spec F-08 마감 표기 처리).
const isClosed = (n, now) => Boolean(n.deadline) && new Date(n.deadline).getTime() < now.getTime();

// 북마크한 공지·마감 지난 공지 제외, 내용 신호가 있는 후보만, 점수↓ → 게시일↓ → ID↓. 부족해도 억지로 채우지 않는다.
function recommend(candidates, { keywords = [], bookmarkTagSets = [], subscriptions = [], bookmarkedIds = new Set(), now = new Date(), limit = LIMIT } = {}) {
  const tagSets = usableTagSets(bookmarkTagSets);
  if (keywords.length === 0 && tagSets.length === 0) return []; // 내용 신호 없음 → 호출한 쪽에서 최근 공지로 대체
  return candidates
    .filter((n) => !bookmarkedIds.has(String(n.id)) && !isClosed(n, now))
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

module.exports = { isClosed, WEIGHTS, WEAK_WORDS, RECENT_DAYS, LIMIT, relatedWords, keywordScore, jaccard, bookmarkScore, recencyScore, subscriptionScore, scoreNotice, recommend };
