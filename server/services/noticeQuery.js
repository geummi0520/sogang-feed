// F-02 목록 / F-05 검색 입력 검증과 MongoDB 조건 생성 (DB 접근 없음 -> 단위 테스트 가능)
const { HttpError } = require('../utils/httpError');
const { DAY_MS, kstDateString } = require('../utils/time');

const PAGE_SIZE = 20;
const MAX_PAGE = 1000;
const MAX_Q = 100;
const MAX_SOURCES = 20;
const PERIODS = { '7d': 7, '30d': 30, all: null };
const NEW_WINDOW_MS = 3 * DAY_MS; // F-02: 게시 후 3일 이내 NEW

// 정규식 특수문자 이스케이프 -> 리터럴 부분 일치
function escapeRegex(s) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function one(v) {
  // ?q=a&q=b 처럼 배열로 오면 거부
  if (Array.isArray(v)) throw new HttpError(400, '같은 파라미터를 여러 번 보낼 수 없습니다.');
  return v;
}

// req.query -> 검증된 검색 조건. knownSources: 유효한 source ID Set
function parseListQuery(query, knownSources) {
  const feed = one(query.feed) ?? 'all';
  if (feed !== 'all' && feed !== 'subscribed') throw new HttpError(400, 'feed는 all 또는 subscribed입니다.');

  const q = String(one(query.q) ?? '').trim();
  if (q.length > MAX_Q) throw new HttpError(400, `검색어는 ${MAX_Q}자 이하로 입력해 주세요.`);

  let sources = null; // null = 전체
  const rawSources = one(query.sources);
  if (rawSources !== undefined && String(rawSources).trim() !== '') {
    const list = [...new Set(String(rawSources).split(',').map((s) => s.trim()).filter(Boolean))];
    if (list.length > MAX_SOURCES) throw new HttpError(400, '게시판을 너무 많이 선택했습니다.');
    const unknown = list.filter((s) => !knownSources.has(s));
    if (unknown.length) throw new HttpError(400, `알 수 없는 게시판입니다: ${unknown.join(', ').slice(0, 100)}`);
    sources = list;
  }

  const period = one(query.period) ?? 'all';
  if (!(period in PERIODS)) throw new HttpError(400, 'period는 7d, 30d, all 중 하나입니다.');

  const pageRaw = one(query.page) ?? '1';
  if (!/^\d{1,4}$/.test(String(pageRaw))) throw new HttpError(400, 'page는 1 이상의 정수입니다.');
  const page = Number(pageRaw);
  if (page < 1 || page > MAX_PAGE) throw new HttpError(400, `page는 1~${MAX_PAGE} 사이입니다.`);

  return { feed, q, sources, period, page };
}

// 검증된 조건 -> MongoDB filter. now는 테스트에서 주입
function buildFilter({ q, sources, period }, { allowedSources, now = new Date() }) {
  const and = [];

  // 출처: 선택한 것 ∩ 허용된 것(공개 가능한 출처)
  const targets = sources ? sources.filter((s) => allowedSources.includes(s)) : allowedSources;
  and.push({ source: { $in: targets } });

  if (PERIODS[period]) {
    and.push({ date: { $gte: new Date(now.getTime() - PERIODS[period] * DAY_MS) } });
  }

  if (q) {
    const re = new RegExp(escapeRegex(q), 'i');
    // F-05: 제목 + searchableText(없으면 excerpt)
    and.push({
      $or: [{ title: re }, { searchableText: re }, { searchableText: null, excerpt: re }],
    });
  }
  return and.length === 1 ? and[0] : { $and: and };
}

// DB 문서 -> 목록 카드 응답
// bookmarkedIds: 로그인 사용자의 북마크 ID Set(비로그인이면 null → 항상 false)
function toListItem(doc, { sourceNames, now = new Date(), bookmarkedIds = null }) {
  return {
    id: String(doc._id),
    source: doc.source,
    sourceName: sourceNames.get(doc.source) || doc.source,
    title: doc.title,
    date: kstDateString(doc.date),
    url: doc.url,
    isNew: now.getTime() - doc.date.getTime() < NEW_WINDOW_MS && doc.date.getTime() <= now.getTime(),
    bookmarked: bookmarkedIds ? bookmarkedIds.has(String(doc._id)) : false,
    deadlineRaw: doc.deadlineRaw ?? null,
    deadline: doc.deadline ? new Date(doc.deadline).toISOString() : null,
    tags: doc.tags || [],
  };
}

module.exports = { PAGE_SIZE, MAX_Q, escapeRegex, parseListQuery, buildFilter, toListItem };
