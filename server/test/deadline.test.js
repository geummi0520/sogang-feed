// 마감일 계산(parseDeadline)과 배지 상태(deadlineStatus), 리마인더 마감 우선, 추천 R=0 경계값 (DB 없이 실행)
const test = require('node:test');
const assert = require('node:assert');
const { extractDeadline, parseDeadline, normalizeNotice } = require('../crawler/normalize');
const { isDue, isUrgent, pickReminders } = require('../algorithms/reminder');
const { recommend } = require('../algorithms/recommend');
const { deadlineStatus } = require('../../client/src/utils/deadline.js');

const kst = (s) => new Date(`${s}+09:00`); // "2026-12-31T23:59:59" -> KST 시각
const posted = (s) => kst(`${s}T00:00:00`);
const iso = (d) => d && d.toISOString();

test("한글 표기 'M월 D일', 'YY년 M월 D일'도 마감으로 추출(놓쳤던 실제 제목 3건)", () => {
  assert.strictEqual(extractDeadline('『서강법률논총』제16권 제1호 원고모집(~27년 1월 3일)'), '~27년 1월 3일');
  assert.strictEqual(extractDeadline('학생증 신청 안내 (우리은행 앱 신청 必, 4월 1일~4월 14일 신청 가능 기간)'), '4월 1일~4월 14일');
  assert.strictEqual(extractDeadline('신입생 학생증 신청 및 수령 방법 (… 4월 1일~4월 14일 신청 가능 기간)'), '4월 1일~4월 14일');
  // 물결·마감 없는 한글 날짜는 행사일
  assert.strictEqual(extractDeadline('[CGSI] 10월 16일 콜로키움 안내'), null);
  assert.strictEqual(extractDeadline('세미나 (9월29일 오후 5시30분, PA관 101호)'), null);
});

test('마감일: 기간이면 끝 날짜, 날짜만 있으면 그날 23:59:59(KST), 시각이 있으면 그 시각', () => {
  assert.strictEqual(iso(parseDeadline('11/26~12/09', posted('2026-11-25'))), iso(kst('2026-12-09T23:59:59')));
  assert.strictEqual(iso(parseDeadline('~12/18(금) 18:00', posted('2026-12-16'))), iso(kst('2026-12-18T18:00:00')));
  assert.strictEqual(iso(parseDeadline('1/15 마감', posted('2026-12-18'))), iso(kst('2027-01-15T23:59:59')));
  assert.strictEqual(iso(parseDeadline('4월 1일~4월 14일', posted('2026-02-27'))), iso(kst('2026-04-14T23:59:59')));
});

test('연도: 명시된 연도(2·4자리) 우선, 없으면 게시일 연도', () => {
  assert.strictEqual(iso(parseDeadline('~26.12.27', posted('2026-12-01'))), iso(kst('2026-12-27T23:59:59')));
  assert.strictEqual(iso(parseDeadline('~2027.1.5', posted('2026-12-24'))), iso(kst('2027-01-05T23:59:59')));
  assert.strictEqual(iso(parseDeadline('~27년 1월 3일', posted('2026-12-01'))), iso(kst('2027-01-03T23:59:59')));
});

test('연말·연초: 게시월보다 석 달 이상 앞선 달이면 다음 해', () => {
  assert.strictEqual(iso(parseDeadline('~1/3', posted('2026-12-31'))), iso(kst('2027-01-03T23:59:59'))); // 12월→1월: 다음 해
  assert.strictEqual(iso(parseDeadline('2/26 마감', posted('2026-12-01'))), iso(kst('2027-02-26T23:59:59')));
  assert.strictEqual(iso(parseDeadline('~9/30', posted('2026-12-01'))), iso(kst('2027-09-30T23:59:59'))); // 정확히 3달 앞 → 다음 해
  assert.strictEqual(iso(parseDeadline('~10/16', posted('2026-12-01'))), iso(kst('2026-10-16T23:59:59'))); // 2달 앞 → 같은 해(이미 지난 마감)
  assert.strictEqual(iso(parseDeadline('~12/31', posted('2027-01-02'))), iso(kst('2027-12-31T23:59:59'))); // 1월 게시 12월 마감은 같은 해
  assert.strictEqual(iso(parseDeadline('~12/31', posted('2026-12-31'))), iso(kst('2026-12-31T23:59:59')));
});

test('읽을 수 없는 날짜는 null', () => {
  assert.strictEqual(parseDeadline('~2/30', posted('2026-01-10')), null);
  assert.strictEqual(parseDeadline('~13/1', posted('2026-01-10')), null);
  assert.strictEqual(parseDeadline(null, posted('2026-01-10')), null);
});

test('정규화하면 deadline도 저장', () => {
  const doc = normalizeNotice('computing', { originId: '1', title: '모집 (~1/3)', url: 'https://computing.sogang.ac.kr/x', dateText: '2026-12-20' }, { allowedHosts: ['computing.sogang.ac.kr'] });
  assert.strictEqual(iso(doc.deadline), iso(kst('2027-01-03T23:59:59')));
  const none = normalizeNotice('computing', { originId: '2', title: '안내', url: 'https://computing.sogang.ac.kr/y', dateText: '2026-12-20' }, { allowedHosts: ['computing.sogang.ac.kr'] });
  assert.strictEqual(none.deadline, null);
});

test('배지: 8일 이상 "M/D 마감", 1~7일 "D-n", 당일 "오늘 마감"(모두 빨강), 지나면 회색 "마감됨"', () => {
  const now = kst('2026-12-26T10:00:00');
  const at = (s) => kst(s).toISOString();
  assert.deepStrictEqual(deadlineStatus(at('2027-01-15T23:59:59'), now), { kind: 'later', label: '1/15 마감', closed: false });
  assert.strictEqual(deadlineStatus(at('2027-01-03T23:59:59'), now).label, '1/3 마감'); // 8일
  assert.strictEqual(deadlineStatus(at('2027-01-02T23:59:59'), now).label, 'D-7');
  assert.strictEqual(deadlineStatus(at('2026-12-27T00:30:00'), now).label, 'D-1'); // 날짜 기준(14시간 남아도 내일이면 D-1)
  assert.deepStrictEqual(deadlineStatus(at('2026-12-26T23:59:59'), now), { kind: 'today', label: '오늘 마감', closed: false });
  assert.strictEqual(deadlineStatus(at('2026-12-26T10:00:00'), now).label, '오늘 마감'); // 정확히 지금
  assert.deepStrictEqual(deadlineStatus(at('2026-12-26T09:59:59'), now), { kind: 'closed', label: '마감됨', closed: true }); // 오늘이지만 시각 지남
  assert.strictEqual(deadlineStatus(at('2026-12-25T23:59:59'), now).label, '마감됨');
  assert.strictEqual(deadlineStatus(null, now), null);
  // 연말 → 연초 D-day
  assert.strictEqual(deadlineStatus(at('2027-01-01T23:59:59'), kst('2026-12-31T23:00:00')).label, 'D-1');
});

// ---- 리마인더 ----
const NOW = kst('2026-12-26T12:00:00');
const hoursAgo = (h) => new Date(NOW.getTime() - h * 3600000);
const daysLater = (d) => new Date(NOW.getTime() + d * 86400000);
const bm = (id, o) => ({ noticeId: id, savedAt: hoursAgo(30), lastViewedAt: null, dismissedAt: null, deadline: null, ...o });

test('마감 7일 이내 + 마지막 확인 24시간 경과면 72시간 전이라도 리마인더', () => {
  assert.strictEqual(isDue(bm('a', { deadline: daysLater(3) }), NOW), true);
  assert.strictEqual(isDue(bm('a', { savedAt: hoursAgo(23), deadline: daysLater(3) }), NOW), false); // 24시간 안 됨
  assert.strictEqual(isDue(bm('a', { savedAt: hoursAgo(24), deadline: daysLater(3) }), NOW), true); // 정확히 24시간
  assert.strictEqual(isUrgent(bm('a', { deadline: daysLater(7) }), NOW), true); // 정확히 7일
  assert.strictEqual(isUrgent(bm('a', { deadline: new Date(daysLater(7).getTime() + 1000) }), NOW), false);
  assert.strictEqual(isDue(bm('a', { deadline: daysLater(8) }), NOW), false); // 8일: 72시간 규칙만
});

test('마감 지난 북마크는 임박이 아니고, 72시간 미열람이면 숨기지 않고 표시', () => {
  assert.strictEqual(isUrgent(bm('a', { savedAt: hoursAgo(100), deadline: hoursAgo(1) }), NOW), false);
  const r = pickReminders([bm('a', { savedAt: hoursAgo(100), deadline: hoursAgo(1) })], NOW);
  assert.strictEqual(r.length, 1);
  assert.strictEqual(r[0].kind, 'stale');
  assert.strictEqual(isDue(bm('a', { savedAt: hoursAgo(30), deadline: hoursAgo(1) }), NOW), false); // 72시간 전이면 없음
});

test('정렬: 마감 임박(마감 빠른 순) 먼저, 그다음 72시간 미열람(오래된 순), 최대 3개', () => {
  const list = [
    bm('old', { savedAt: hoursAgo(500) }),
    bm('d5', { deadline: daysLater(5) }),
    bm('old2', { savedAt: hoursAgo(300) }),
    bm('d2', { deadline: daysLater(2) }),
    bm('dismissed', { deadline: daysLater(1), dismissedAt: hoursAgo(1) }),
  ];
  const r = pickReminders(list, NOW);
  assert.deepStrictEqual(r.map((x) => x.bookmark.noticeId), ['d2', 'd5', 'old']);
  assert.deepStrictEqual(r.map((x) => x.kind), ['deadline', 'deadline', 'stale']);
});

// ---- 추천 ----
test('추천: 마감 지난 공지는 추천하지 않음(마감 전·마감 없음은 그대로)', () => {
  const now = NOW;
  const n = (id, deadline) => ({ id, title: '인턴 모집', body: '', tags: [], date: hoursAgo(24), source: 'x', deadline });
  const r = recommend([n('closed', hoursAgo(1)), n('open', daysLater(3)), n('none', null), n('today', new Date(NOW.getTime() + 60000))], { keywords: ['인턴'], now });
  assert.deepStrictEqual(r.map((x) => x.notice.id).sort(), ['none', 'open', 'today']);
  assert.ok(r[0].breakdown.recency > 0.9); // R은 원래 식 그대로
});
