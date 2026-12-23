// 어댑터 결과 -> 공통 공지 스키마(spec.md 7.1). 필수 필드가 잘못되면 null 반환(저장하지 않음).
const { makeTags } = require('../algorithms/tagger');

const EXCERPT_MAX = 500;
const SEARCHABLE_MAX = 3000;
const EMAIL_RE = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/g;

// 제목 속 마감 표기 원문. 예: "~12/28(월)", "~12.22", "~12/18(금) 18:00". 날짜로 변환하지 않는다.
const DEADLINE_RE = /~\s*\d{1,2}\s*[./]\s*\d{1,2}\.?(?:\s*\([^)]{1,3}\))?(?:\s*\d{1,2}:\d{2})?/;

function extractDeadline(title) {
  const m = (title || '').match(DEADLINE_RE);
  return m ? m[0].replace(/\s+/g, ' ').trim() : null;
}

// "YYYY-MM-DD" -> 한국시간 자정 기준 Date
function parseKstDate(text) {
  const m = (text || '').match(/^(\d{4})[-.](\d{2})[-.](\d{2})$/);
  if (!m) return null;
  const d = new Date(`${m[1]}-${m[2]}-${m[3]}T00:00:00+09:00`);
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

// bodyText: 상세 평문(없으면 undefined -> excerpt/searchableText를 건드리지 않음)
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

  if (bodyText !== undefined) {
    const plain = (bodyText || '').replace(EMAIL_RE, '[이메일 생략]');
    const oneLine = plain.replace(/\s+/g, ' ').trim();
    doc.excerpt = oneLine.slice(0, EXCERPT_MAX);
    // 상세를 받았으면 빈 문자열이라도 저장(이미지만 있는 공지). null = 아직 상세 미확보.
    doc.searchableText = plain.slice(0, SEARCHABLE_MAX);
    doc.tags = makeTags(`${title}\n${plain}`);
  }
  // bodyText가 없으면 excerpt/searchableText/tags를 넣지 않는다(기존 값 유지).
  return doc;
}

module.exports = { normalizeNotice, extractDeadline, parseKstDate };
