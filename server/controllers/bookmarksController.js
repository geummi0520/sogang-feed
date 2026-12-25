// F-07 북마크: 등록·해제(멱등), 내 북마크 목록
const mongoose = require('mongoose');
const User = require('../models/User');
const Notice = require('../models/Notice');
const { HttpError } = require('../utils/httpError');
const { parseNoticeId } = require('../utils/objectId');
const { loadSources } = require('../services/sourceCatalog');
const { toListItem, PAGE_SIZE } = require('../services/noticeQuery');

const MAX_BOOKMARKS = 300;
const LIST_FIELDS = { source: 1, title: 1, date: 1, url: 1, deadlineRaw: 1, deadline: 1, tags: 1 };

// POST /api/me/bookmarks/:noticeId — 이미 있으면 그대로(200), 새로 저장하면 201
async function addBookmark(req, res) {
  const noticeId = parseNoticeId(req.params.noticeId);
  const sources = await loadSources();
  const exists = await Notice.exists({ _id: noticeId, source: { $in: sources.readable } });
  if (!exists) throw new HttpError(404, '공지를 찾을 수 없습니다.');

  const oid = new mongoose.Types.ObjectId(noticeId);
  const savedAt = new Date();
  // 조건부 업데이트로 같은 공지는 한 번만 들어간다(동시 요청에도 중복 없음). 개수 제한도 같은 조건에 건다.
  const r = await User.updateOne(
    { _id: req.user._id, 'bookmarks.noticeId': { $ne: oid }, [`bookmarks.${MAX_BOOKMARKS - 1}`]: { $exists: false } },
    { $push: { bookmarks: { noticeId: oid, savedAt, lastViewedAt: null, dismissedAt: null } } }
  );
  if (r.modifiedCount === 1) return res.status(201).json({ noticeId, bookmarked: true, savedAt });

  const user = await User.findOne({ _id: req.user._id, 'bookmarks.noticeId': oid }, { 'bookmarks.$': 1 }).lean();
  if (user) return res.json({ noticeId, bookmarked: true, savedAt: user.bookmarks[0].savedAt });
  throw new HttpError(400, `북마크는 최대 ${MAX_BOOKMARKS}개까지 저장할 수 있어요.`);
}

// DELETE /api/me/bookmarks/:noticeId — 없어도 성공(멱등). 리마인더 상태도 함께 사라진다.
async function removeBookmark(req, res) {
  const noticeId = parseNoticeId(req.params.noticeId);
  await User.updateOne({ _id: req.user._id }, { $pull: { bookmarks: { noticeId: new mongoose.Types.ObjectId(noticeId) } } });
  res.json({ noticeId, bookmarked: false });
}

// GET /api/me/bookmarks?page=1 — 최근 저장한 순
async function listBookmarks(req, res) {
  const raw = req.query.page ?? '1';
  if (typeof raw !== 'string' || !/^\d{1,4}$/.test(raw) || Number(raw) < 1) throw new HttpError(400, '잘못된 페이지입니다.');
  const page = Number(raw);

  const sorted = [...req.user.bookmarks].sort((a, b) => b.savedAt - a.savedAt);
  const slice = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const sources = await loadSources();
  const docs = await Notice.find({ _id: { $in: slice.map((b) => b.noticeId) }, source: { $in: sources.readable } }, LIST_FIELDS).lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  const now = new Date();

  res.json({
    page,
    pageSize: PAGE_SIZE,
    total: sorted.length,
    hasMore: page * PAGE_SIZE < sorted.length,
    items: slice
      .filter((b) => byId.has(String(b.noticeId))) // 원본에서 사라진 공지는 건너뜀
      .map((b) => ({
        ...toListItem(byId.get(String(b.noticeId)), { sourceNames: sources.names, now }),
        bookmarked: true,
        savedAt: b.savedAt,
        lastViewedAt: b.lastViewedAt,
      })),
  });
}

module.exports = { addBookmark, removeBookmark, listBookmarks, MAX_BOOKMARKS };
