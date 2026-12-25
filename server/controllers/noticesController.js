const mongoose = require('mongoose');
const User = require('../models/User');
const Notice = require('../models/Notice');
const { HttpError } = require('../utils/httpError');
const { loadSources } = require('../services/sourceCatalog');
const { PAGE_SIZE, parseListQuery, buildFilter, toListItem } = require('../services/noticeQuery');
const { bookmarkedIds } = require('../services/bookmarkState');
const { parseNoticeId } = require('../utils/objectId');

const LIST_FIELDS = { source: 1, title: 1, date: 1, url: 1, deadlineRaw: 1, tags: 1 };

// GET /api/notices?feed=all&q=&sources=a,b&period=7d|30d|all&page=1
async function listNotices(req, res) {
  const sources = await loadSources();
  const params = parseListQuery(req.query, sources.known);
  if (params.feed === 'subscribed') {
    // F-04 구독 피드는 로그인 구현 후 지원
    throw new HttpError(401, '구독 피드는 로그인이 필요합니다.');
  }

  const now = new Date();
  const filter = buildFilter(params, { allowedSources: sources.readable, now });
  const [total, docs, marked] = await Promise.all([
    Notice.countDocuments(filter),
    Notice.find(filter, LIST_FIELDS)
      .sort({ date: -1, _id: -1 }) // 안정 정렬: 같은 날짜는 _id 내림차순
      .skip((params.page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .lean(),
    bookmarkedIds(req),
  ]);

  res.json({
    page: params.page,
    pageSize: PAGE_SIZE,
    total,
    hasMore: params.page * PAGE_SIZE < total,
    items: docs.map((d) => toListItem(d, { sourceNames: sources.names, now, bookmarkedIds: marked })),
  });
}

// GET /api/notices/:id  (상태를 바꾸지 않는다. 열람 기록은 별도 POST)
async function getNotice(req, res) {
  const id = parseNoticeId(req.params.id);
  const sources = await loadSources();
  const doc = await Notice.findOne(
    { _id: id, source: { $in: sources.readable } },
    { searchableText: 0 } // F-06: 상세는 허용 범위 미리보기(excerpt)만 제공
  ).lean();
  if (!doc) throw new HttpError(404, '공지를 찾을 수 없습니다.');

  const now = new Date();
  const marked = await bookmarkedIds(req);
  res.json({
    ...toListItem(doc, { sourceNames: sources.names, now, bookmarkedIds: marked }),
    category: doc.category ?? null,
    excerpt: doc.excerpt || '',
    views: doc.views ?? null,
    crawledAt: doc.crawledAt,
  });
}

// POST /api/notices/:id/view — 북마크한 공지를 실제로 열었을 때만 lastViewedAt 갱신(F-07·F-08). 아니면 변경 없음.
async function recordView(req, res) {
  const id = parseNoticeId(req.params.id);
  const r = await User.updateOne(
    { _id: req.user._id, 'bookmarks.noticeId': new mongoose.Types.ObjectId(id) },
    { $set: { 'bookmarks.$.lastViewedAt': new Date() } }
  );
  res.json({ noticeId: id, recorded: r.modifiedCount === 1 });
}

module.exports = { listNotices, getNotice, recordView };
