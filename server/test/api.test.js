// 목록·검색 입력 검증과 조건 생성, 공개 수집 상태 (DB 없이 실행)
const test = require('node:test');
const assert = require('node:assert');
const { escapeRegex, parseListQuery, buildFilter, toListItem } = require('../services/noticeQuery');
const { publicStatus, toPublicSource } = require('../services/sourceStatus');

const KNOWN = new Set(['scholarship', 'computing', 'event']);

test('정규식 특수문자는 리터럴로 이스케이프', () => {
  for (const s of ['(', '[', '*', '+', '?', '.*', '\\', '^$', '|', '{2}', '(~12/28)', 'C++']) {
    const re = new RegExp(escapeRegex(s), 'i'); // 생성 시 예외 없어야 함
    assert.ok(re.test(`앞${s}뒤`), s);
  }
  assert.ok(!new RegExp(escapeRegex('.*'), 'i').test('아무 글자'));
});

test("'장학' 검색 조건은 '장학금'을 포함한 제목·본문과 일치", () => {
  const { q } = parseListQuery({ q: '  장학 ' }, KNOWN);
  const f = buildFilter({ q, sources: null, period: 'all' }, { allowedSources: ['scholarship'] });
  const or = f.$and.find((c) => c.$or).$or;
  assert.ok(or[0].title.test('2027-1학기 교내장학금 신청 안내'));
  assert.ok(or[1].searchableText.test('국가장학금 신청'));
  assert.deepStrictEqual(Object.keys(or[2]), ['searchableText', 'excerpt']); // 본문 없으면 excerpt
});

test('parseListQuery: 기본값, 공백 제거, 중복 출처 제거', () => {
  assert.deepStrictEqual(parseListQuery({}, KNOWN), { feed: 'all', q: '', sources: null, period: 'all', page: 1 });
  const p = parseListQuery({ q: '  장학 ', sources: 'scholarship,,scholarship,event', period: '7d', page: '3' }, KNOWN);
  assert.deepStrictEqual(p, { feed: 'all', q: '장학', sources: ['scholarship', 'event'], period: '7d', page: 3 });
});

test('parseListQuery: 잘못된 입력은 400', () => {
  const bad = [
    { q: 'a'.repeat(101) },
    { sources: 'nope' },
    { period: '1y' },
    { page: '0' },
    { page: '-1' },
    { page: 'abc' },
    { page: '1001' },
    { feed: 'x' },
    { q: ['a', 'b'] },
  ];
  for (const q of bad) assert.throws(() => parseListQuery(q, KNOWN), (e) => e.status === 400, JSON.stringify(q));
  assert.doesNotThrow(() => parseListQuery({ q: 'a'.repeat(100) }, KNOWN));
});

test('buildFilter: 선택 출처 ∩ 허용 출처, 기간', () => {
  const now = new Date('2026-12-24T00:00:00Z');
  const f = buildFilter({ q: '', sources: ['scholarship', 'never-ok'], period: '7d' }, { allowedSources: ['scholarship', 'event'], now });
  assert.deepStrictEqual(f.$and[0], { source: { $in: ['scholarship'] } });
  assert.strictEqual(f.$and[1].date.$gte.toISOString(), '2026-12-17T00:00:00.000Z');
  assert.deepStrictEqual(buildFilter({ q: '', sources: null, period: 'all' }, { allowedSources: ['a'] }), { source: { $in: ['a'] } });
});

test('toListItem: KST 날짜, 게시 후 3일 이내 NEW (기준 시각 주입)', () => {
  const doc = { _id: 'x', source: 'computing', title: 't', url: 'u', date: new Date('2026-12-22T15:00:00Z'), tags: [] };
  const names = new Map([['computing', '소융대 학사']]);
  const at = (iso) => toListItem(doc, { sourceNames: names, now: new Date(iso) });
  assert.strictEqual(at('2026-12-24T00:00:00Z').date, '2026-12-23');
  assert.strictEqual(at('2026-12-24T00:00:00Z').sourceName, '소융대 학사');
  assert.strictEqual(at('2026-12-25T14:59:00Z').isNew, true);
  assert.strictEqual(at('2026-12-25T15:00:00Z').isNew, false);
  assert.strictEqual(at('2026-12-24T00:00:00Z').deadlineRaw, null);
});

test('F-11 공개 상태: never / ok / delayed / error, 내부 정보 미노출', () => {
  const now = new Date('2026-12-24T12:00:00Z');
  assert.strictEqual(publicStatus({ lastSuccessAt: null }, now), 'never');
  assert.strictEqual(publicStatus({ lastSuccessAt: new Date('2026-12-24T09:00:00Z'), lastStatus: 'ok' }, now), 'ok');
  assert.strictEqual(publicStatus({ lastSuccessAt: new Date('2026-12-23T09:00:00Z'), lastStatus: 'ok' }, now), 'delayed');
  // 최근 시도가 실패해도 이전 정상 데이터가 있으면 '실패'가 아니라 '지연'
  assert.strictEqual(publicStatus({ lastSuccessAt: new Date('2026-12-24T09:00:00Z'), lastStatus: 'error' }, now), 'delayed');
  assert.strictEqual(publicStatus({ lastSuccessAt: null, lastStatus: 'error' }, now), 'never');
  const pub = toPublicSource({ _id: 'a', name: 'A', config: { x: 1 }, lastError: 'secret', lastSuccessAt: null }, now);
  assert.ok(!('config' in pub) && !('lastError' in pub));
});
