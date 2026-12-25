// F-10 추천 점수: 입력을 바꾸면 결과(순위·이유·점수)가 달라지는지 확인 (DB 없이 실행)
const test = require('node:test');
const assert = require('node:assert');
const { recommend, scoreNotice, keywordScore, recencyScore } = require('../algorithms/recommend');

const NOW = new Date('2026-12-25T03:00:00Z');
const daysAgo = (d) => new Date(NOW.getTime() - d * 86400000);
const NOTICES = [
  { id: 'a1', title: '2027-1학기 교내장학금 신청 안내', body: '', date: daysAgo(10), source: 'scholarship' },
  { id: 'a2', title: '[채용] 웹 개발 인턴 모집', body: '', date: daysAgo(3), source: 'computing-career' },
  { id: 'a3', title: '겨울 계절학기 수강 안내', body: '근로장학생도 신청할 수 있습니다', date: daysAgo(1), source: 'academic' },
  { id: 'a4', title: 'AI 해커톤 참가팀 모집', body: '인턴십 연계 혜택', date: daysAgo(0), source: 'computing-external' },
];
const ids = (r) => r.map((x) => x.notice.id);

test("키워드를 '장학'에서 '인턴'으로 바꾸면 추천 순위와 이유가 바뀐다", () => {
  const ctx = { subscriptions: [], now: NOW };
  const scholar = recommend(NOTICES, { ...ctx, keywords: ['장학'] });
  const intern = recommend(NOTICES, { ...ctx, keywords: ['인턴'] });
  assert.deepStrictEqual(ids(scholar), ['a1', 'a3']); // 제목 일치(1) > 본문 일치(0.4)
  assert.deepStrictEqual(ids(intern), ['a2', 'a4']);
  assert.deepStrictEqual(scholar[0].reasons, ["제목에 관심 키워드 '장학' 포함"]);
  assert.deepStrictEqual(scholar[1].reasons, ["본문에 관심 키워드 '장학' 포함"]);
  assert.deepStrictEqual(intern[0].reasons, ["제목에 관심 키워드 '인턴' 포함"]);
});

test('K = min(1, 키워드별 점수 합): 제목 1, 본문만 0.4, 키워드가 많아도 1을 넘지 않음', () => {
  assert.strictEqual(keywordScore(NOTICES[3], ['인턴']).score, 0.4);
  assert.strictEqual(keywordScore(NOTICES[3], ['인턴', '해커톤']).score, 1); // 0.4 + 1 → 1
  assert.strictEqual(keywordScore(NOTICES[2], ['인턴']).score, 0);
  // 키워드를 여러 개 등록해도 일치한 공지의 점수가 낮아지지 않음(개수로 나누지 않음)
  const one = scoreNotice(NOTICES[0], { keywords: ['장학'], now: NOW }).score;
  const many = scoreNotice(NOTICES[0], { keywords: ['장학', '인턴', '해커톤', '특강'], now: NOW }).score;
  assert.strictEqual(one, many);
});

test('R: 30일 선형 감소, 미래 날짜는 1, 30일 넘으면 0', () => {
  assert.strictEqual(recencyScore(daysAgo(0), NOW), 1);
  assert.strictEqual(recencyScore(daysAgo(15), NOW), 0.5);
  assert.strictEqual(recencyScore(daysAgo(45), NOW), 0);
  assert.strictEqual(recencyScore(new Date(NOW.getTime() + 86400000), NOW), 1);
});

test('빠진 요소는 가중치에서 빼고 남은 합으로 정규화(점수 0~1)', () => {
  // 키워드 있음: (0.6·1 + 0.15·R + 0.05·0) / 0.8
  const withK = scoreNotice(NOTICES[0], { keywords: ['장학'], now: NOW });
  const R = recencyScore(NOTICES[0].date, NOW);
  assert.ok(Math.abs(withK.score - (0.6 + 0.15 * R) / 0.8) < 1e-9);
  // 키워드 없음: K 제외 → (0.15·R + 0.05·C) / 0.2, breakdown.keyword는 null(0점과 구분)
  const noK = scoreNotice(NOTICES[0], { keywords: [], subscriptions: ['scholarship'], now: NOW });
  assert.strictEqual(noK.breakdown.keyword, null);
  assert.ok(Math.abs(noK.score - (0.15 * R + 0.05) / 0.2) < 1e-9);
  assert.ok(withK.score <= 1 && noK.score <= 1);
});

test('구독(C)을 바꾸면 같은 키워드 점수끼리 순위가 바뀐다', () => {
  const twins = [
    { id: 'b1', title: '장학 안내 A', body: '', date: daysAgo(2), source: 'scholarship' },
    { id: 'b2', title: '장학 안내 B', body: '', date: daysAgo(2), source: 'computing' },
  ];
  assert.deepStrictEqual(ids(recommend(twins, { keywords: ['장학'], subscriptions: ['computing'], now: NOW })), ['b2', 'b1']);
  const r = recommend(twins, { keywords: ['장학'], subscriptions: ['scholarship'], now: NOW });
  assert.deepStrictEqual(ids(r), ['b1', 'b2']);
  assert.ok(r[0].reasons.includes('구독 중인 게시판의 공지'));
  assert.strictEqual(r[0].breakdown.subscription, 1);
});

test('북마크한 공지 제외, 내용 신호 없는 후보 제외, 키워드 없으면 개인화 결과 없음, 최대 5개', () => {
  assert.deepStrictEqual(ids(recommend(NOTICES, { keywords: ['장학'], bookmarkedIds: new Set(['a1']), now: NOW })), ['a3']);
  assert.deepStrictEqual(recommend(NOTICES, { keywords: ['없는단어'], now: NOW }), []);
  assert.deepStrictEqual(recommend(NOTICES, { keywords: [], subscriptions: ['scholarship'], now: NOW }), []);
  const many = Array.from({ length: 8 }, (_, i) => ({ id: `c${i}`, title: `장학 ${i}`, body: '', date: daysAgo(i), source: 'x' }));
  assert.deepStrictEqual(ids(recommend(many, { keywords: ['장학'], now: NOW })), ['c0', 'c1', 'c2', 'c3', 'c4']);
});

test('점수가 같으면 게시일↓, 같은 날이면 ID↓', () => {
  const same = [
    { id: 'd1', title: '장학', body: '', date: daysAgo(1), source: 'x' },
    { id: 'd3', title: '장학', body: '', date: daysAgo(1), source: 'x' },
    { id: 'd2', title: '장학', body: '', date: daysAgo(1), source: 'x' },
  ];
  assert.deepStrictEqual(ids(recommend(same, { keywords: ['장학'], now: NOW })), ['d3', 'd2', 'd1']);
});
