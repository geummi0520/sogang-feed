// 어댑터 결과 -> 공통 공지 스키마(spec.md 7.1). 필수 필드가 잘못되면 null 반환(저장하지 않음).
const { makeTags } = require('../algorithms/tagger');

const EXCERPT_MAX = 500;
const SEARCHABLE_MAX = 20000; // 상세 화면에 본문 전체를 보여주므로 넉넉히(12/26: 3000 → 20000)
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

// 제목 속 마감 표기 원문(spec F-08 마감 표기 처리)
// 예: "~12/28(월)", "~12.22", "~12/18(금) 18:00", "~26.12.27", 기간이면 시작일까지 "12/7~12/20",
//     물결 없이 "마감"을 붙인 "1/15 마감"(대표 홈페이지 장학공지에 많음),
//     한글 표기 "4월 1일~4월 14일", "~27년 1월 3일".
// "12/16(수) 개최"처럼 물결·마감 없는 날짜는 행사일이라 잡지 않는다. "(12/1~)"처럼 끝이 없는 것도 제외.
const TAIL = String.raw`(?:\s*\([^)]{1,3}\))?(?:\s*\d{1,2}:\d{2})?`;
const MD = String.raw`(?:\d{2,4}\s*[./]\s*)?\d{1,2}\s*[./]\s*\d{1,2}\.?${TAIL}`;
const KMD = String.raw`(?:\d{2,4}\s*년\s*)?\d{1,2}\s*월\s*\d{1,2}\s*일${TAIL}`;
const DATE = `(?:${MD}|${KMD})`;
const DEADLINE_RES = [
  new RegExp(String.raw`(?:${DATE}\s*)?[~～]\s*${DATE}`),
  new RegExp(String.raw`${DATE}\s*마감`),
];

function extractDeadline(title) {
  for (const re of DEADLINE_RES) {
    const m = (title || '').match(re);
    if (m) return m[0].replace(/\s+/g, ' ').trim();
  }
  return null;
}

// 마감 표기 원문 -> 마감 시각(Date, 한국시간). 읽을 수 없으면 null.
// - 기간이면 끝 날짜("11/26~12/09" -> 12/09)
// - 연도가 없으면 게시일의 연도. 단, 게시월보다 석 달 이상 앞선 달이면 다음 해(12월 게시 "1/15 마감" -> 다음 해 1/15)
// - 두 자리 연도는 20xx
// - 시각이 있으면 그 시각, 날짜만 있으면 그날 23:59:59
const DATE_PARTS = /(?:(\d{2,4})\s*[./년]\s*)?(\d{1,2})\s*[./월]\s*(\d{1,2})\s*일?\.?(?:\s*\([^)]{1,3}\))?(?:\s*(\d{1,2}):(\d{2}))?/;
function parseDeadline(raw, postedAt) {
  if (!raw || !postedAt) return null;
  const end = raw.split(/[~～]/).pop().replace(/마감/, '').trim();
  const m = end.match(DATE_PARTS);
  if (!m) return null;
  const month = Number(m[2]);
  const day = Number(m[3]);
  const posted = new Date(new Date(postedAt).getTime() + 9 * 3600 * 1000); // KST 달력
  let year;
  if (m[1]) year = m[1].length === 2 ? 2000 + Number(m[1]) : Number(m[1]);
  else {
    year = posted.getUTCFullYear();
    if (posted.getUTCMonth() + 1 - month >= 3) year += 1;
  }
  const hh = m[4] !== undefined ? Number(m[4]) : 23;
  const mi = m[5] !== undefined ? Number(m[5]) : 59;
  const ss = m[4] !== undefined ? 0 : 59;
  if (month < 1 || month > 12 || day < 1 || day > 31 || hh > 23 || mi > 59) return null;
  const utc = Date.UTC(year, month - 1, day, hh - 9, mi, ss);
  const check = new Date(utc + 9 * 3600 * 1000);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null; // 2/30 같은 날짜
  return new Date(utc);
}

// "YYYY-MM-DD" 또는 "YYYY-MM-DD HH:mm:ss" -> 한국시간 기준 Date(시각 없으면 자정)
function parseKstDate(text) {
  const m = (text || '').match(/^(\d{4})[-.](\d{2})[-.](\d{2})(?: (\d{2}):(\d{2}):(\d{2}))?$/);
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T${m[4] || '00'}:${m[5] || '00'}:${m[6] || '00'}+09:00`);
  return Number.isNaN(d.getTime()) ? null : d;
}

function isAllowedUrl(url, allowedHosts) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && allowedHosts.includes(u.host);
  } catch {
    return false;
  }
}

// 상세 평문 -> excerpt(한 줄 요약)·searchableText(줄바꿈 유지한 본문, 검색·상세 표시용). 이메일은 가린다.
function bodyFields(bodyText) {
  const plain = (bodyText || '').replace(EMAIL_RE, '[이메일 생략]');
  return {
    excerpt: plain.replace(/\s+/g, ' ').trim().slice(0, EXCERPT_MAX),
    searchableText: plain.slice(0, SEARCHABLE_MAX),
  };
}

// bodyText: 이번에 받은 상세 평문(없으면 undefined -> excerpt/searchableText를 건드리지 않음)
function normalizeNotice(sourceId, raw, { allowedHosts, bodyText, now = new Date() }) {
  const title = (raw.title || '').replace(/\s+/g, ' ').trim();
  const date = parseKstDate(raw.dateText);
  if (!raw.originId || !title || !date || !raw.url || !isAllowedUrl(raw.url, allowedHosts)) {
    return null;
  }

  const doc = {
    source: sourceId,
    originId: String(raw.originId),
    title,
    url: raw.url,
    date,
    category: raw.category || null,
    views: Number.isFinite(raw.views) ? raw.views : null,
    deadlineRaw: extractDeadline(title),
    crawledAt: now,
  };
  doc.deadline = parseDeadline(doc.deadlineRaw, date);

  // 상세를 받았으면 빈 문자열이라도 저장(이미지만 있는 공지). null = 아직 상세 미확보.
  if (bodyText !== undefined) Object.assign(doc, bodyFields(bodyText));
  // 태그는 제목으로만, 매번 다시 계산 -> 사전을 바꾸면 기존 공지에도 반영된다.
  // 본문까지 보면 "휴학생 불가"(학사), "성적 증명서"(학사), 링크의 careers(취업) 같은 오탐이 많았다(12/23 확인).
  doc.tags = makeTags(title);
  return doc;
}

module.exports = { normalizeNotice, bodyFields, SEARCHABLE_MAX, extractDeadline, parseDeadline, parseKstDate };
