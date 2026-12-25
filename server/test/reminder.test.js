// F-08 리마인더 판단: 기준 시각(now)을 주입해 72시간 경계·dismiss·열람 후를 확인 (DB 없이 실행)
const test = require('node:test');
const assert = require('node:assert');
const { isDue, pickReminders, lastChecked } = require('../algorithms/reminder');

const NOW = new Date('2026-12-26T03:00:00Z');
const hoursAgo = (h) => new Date(NOW.getTime() - h * 3600000);
const bm = (id, o) => ({ noticeId: id, savedAt: hoursAgo(100), lastViewedAt: null, dismissedAt: null, ...o });

test('북마크 후 71시간은 아직, 73시간은 리마인더', () => {
  assert.strictEqual(isDue(bm('a', { savedAt: hoursAgo(71) }), NOW), false);
  assert.strictEqual(isDue(bm('a', { savedAt: hoursAgo(73) }), NOW), true);
});

test('정확히 72시간이면 표시(spec: 72시간 이상), 1초 모자라면 미표시', () => {
  assert.strictEqual(isDue(bm('a', { savedAt: hoursAgo(72) }), NOW), true);
  assert.strictEqual(isDue(bm('a', { savedAt: new Date(hoursAgo(72).getTime() + 1000) }), NOW), false);
});

test('"확인했어요"(dismissedAt)한 북마크는 오래돼도 제외', () => {
  assert.strictEqual(isDue(bm('a', { savedAt: hoursAgo(500), dismissedAt: hoursAgo(1) }), NOW), false);
});

test('상세를 열면(lastViewedAt) 즉시 빠지고, 열람 후 72시간이 다시 지나면 재등장', () => {
  const saved = hoursAgo(200);
  assert.strictEqual(isDue(bm('a', { savedAt: saved, lastViewedAt: hoursAgo(0) }), NOW), false); // 방금 열람
  assert.strictEqual(isDue(bm('a', { savedAt: saved, lastViewedAt: hoursAgo(71) }), NOW), false);
  assert.strictEqual(isDue(bm('a', { savedAt: saved, lastViewedAt: hoursAgo(73) }), NOW), true);
  // 기준은 max(savedAt, lastViewedAt): 열람 기록이 저장보다 이르면 savedAt 기준
  assert.deepStrictEqual(lastChecked(bm('a', { savedAt: hoursAgo(10), lastViewedAt: hoursAgo(50) })), { at: hoursAgo(10).getTime(), basis: 'saved' });
});

test('마지막 확인이 오래된 순 최대 3개, 근거(saved/viewed)와 경과 일수', () => {
  const list = [
    bm('d1', { savedAt: hoursAgo(80) }), // 3일
    bm('d2', { savedAt: hoursAgo(300), lastViewedAt: hoursAgo(130) }), // 열람 후 5일
    bm('d3', { savedAt: hoursAgo(200) }), // 8일
    bm('d4', { savedAt: hoursAgo(100) }), // 4일
    bm('x', { savedAt: hoursAgo(10) }), // 대상 아님
    bm('y', { savedAt: hoursAgo(999), dismissedAt: hoursAgo(5) }), // 확인함
  ];
  const r = pickReminders(list, NOW);
  assert.deepStrictEqual(r.map((x) => x.bookmark.noticeId), ['d3', 'd2', 'd4']);
  assert.deepStrictEqual(r.map((x) => [x.basis, x.days]), [['saved', 8], ['viewed', 5], ['saved', 4]]);
  assert.strictEqual(pickReminders(list, NOW, Infinity).length, 4);
  assert.deepStrictEqual(pickReminders([], NOW), []);
});
