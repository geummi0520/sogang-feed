const test = require('node:test');
const assert = require('node:assert/strict');
const { createRecommendHandler } = require('../controllers/recommendController');

const sourceNames = new Map([
  ['scholarship', '장학공지'],
  ['event', '행사·특강'],
]);

const sources = {
  readable: ['scholarship', 'event'],
  names: sourceNames,
};

const notice = (id, source, title, daysAgo = 1, tags = []) => ({
  _id: id,
  source,
  title,
  date: new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000),
  url: `https://example.com/${id}`,
  deadlineRaw: null,
  tags,
  searchableText: '',
  excerpt: '',
});

function queryResult(value) {
  return {
    sort() { return this; },
    limit() { return this; },
    lean: async () => value,
  };
}

function fakeUserModel(user) {
  return {
    findById() {
      return {
        select() { return this; },
        lean: async () => user,
      };
    },
  };
}

function fakeNoticeModel(candidateDocs, bookmarkDocs = [], calls = []) {
  return {
    find(filter) {
      calls.push(filter);
      return queryResult(filter._id ? bookmarkDocs : candidateDocs);
    },
  };
}

function response() {
  return {
    body: null,
    json(body) {
      this.body = body;
      return body;
    },
  };
}

function handler({ user = null, candidateDocs, bookmarkDocs = [], calls = [] }) {
  return createRecommendHandler({
    UserModel: fakeUserModel(user),
    NoticeModel: fakeNoticeModel(candidateDocs, bookmarkDocs, calls),
    loadSourcesFn: async () => sources,
  });
}

test('추천 컨트롤러: 키워드 일치 공지를 개인화 결과로 반환하고 북마크 공지는 제외', async () => {
  const bookmarked = notice('bookmarked', 'scholarship', '장학금 신청', 2, ['장학']);
  const matched = notice('matched', 'scholarship', '장학금 신청 안내');
  const other = notice('other', 'event', '동아리 모집');
  const res = response();
  const getRecommend = handler({
    user: { subscriptions: ['scholarship'], keywords: ['장학'], bookmarks: [{ noticeId: bookmarked._id }] },
    candidateDocs: [matched, bookmarked, other],
    bookmarkDocs: [bookmarked],
  });

  await getRecommend({ query: { scope: 'all' }, session: { userId: 'u1' } }, res);

  assert.equal(res.body.mode, 'personalized');
  assert.deepEqual(res.body.items.map((item) => item.noticeId), ['matched']);
  assert.equal(res.body.items[0].sourceName, '장학공지');
  assert.equal(res.body.items[0].score > 0, true);
});

test('추천 컨트롤러: 일치 공지가 없으면 구독 출처를 앞세운 최근 공지로 대체', async () => {
  const subscribed = notice('subscribed', 'scholarship', '일반 안내', 5);
  const newer = notice('newer', 'event', '행사 안내', 1);
  const res = response();
  const getRecommend = handler({
    user: { subscriptions: ['scholarship'], keywords: ['없는키워드'], bookmarks: [] },
    candidateDocs: [newer, subscribed],
  });

  await getRecommend({ query: { scope: 'all' }, session: { userId: 'u1' } }, res);

  assert.equal(res.body.mode, 'recent');
  assert.equal(res.body.fallbackReason, 'no-match');
  assert.deepEqual(res.body.items.map((item) => item.noticeId), ['subscribed', 'newer']);
  assert.equal(res.body.items[0].score, null);
});

test('추천 컨트롤러: subscribed 범위는 구독 출처만 조회', async () => {
  const calls = [];
  const res = response();
  const getRecommend = handler({
    user: { subscriptions: ['scholarship'], keywords: [], bookmarks: [] },
    candidateDocs: [notice('a', 'scholarship', '장학 안내')],
    calls,
  });

  await getRecommend({ query: { scope: 'subscribed' }, session: { userId: 'u1' } }, res);

  assert.deepEqual(calls[0].source.$in, ['scholarship']);
  assert.equal(res.body.scope, 'subscribed');
});

test('추천 컨트롤러: 비로그인 subscribed 요청은 401', async () => {
  const getRecommend = handler({ candidateDocs: [] });

  await assert.rejects(
    getRecommend({ query: { scope: 'subscribed' }, session: {} }, response()),
    (error) => error.status === 401
  );
});

test('추천 컨트롤러: 마감 지난 공지는 개인화·대체 목록 모두에서 제외', async () => {
  const past = new Date(Date.now() - 60 * 60 * 1000);
  const future = new Date(Date.now() + 3 * 24 * 60 * 60 * 1000);
  const closed = { ...notice('closed', 'scholarship', '장학금 신청 안내'), deadline: past };
  const open = { ...notice('open', 'scholarship', '장학생 모집', 2), deadline: future };
  const plain = notice('plain', 'event', '행사 안내', 3);

  const res1 = response();
  await handler({ user: { subscriptions: [], keywords: ['장학'], bookmarks: [] }, candidateDocs: [closed, open, plain] })(
    { query: { scope: 'all' }, session: { userId: 'u1' } }, res1);
  assert.equal(res1.body.mode, 'personalized');
  assert.deepEqual(res1.body.items.map((item) => item.noticeId), ['open']);

  const res2 = response();
  await handler({ candidateDocs: [closed, open, plain] })({ query: { scope: 'all' }, session: {} }, res2);
  assert.equal(res2.body.mode, 'recent');
  assert.deepEqual(res2.body.items.map((item) => item.noticeId), ['open', 'plain']);
});
