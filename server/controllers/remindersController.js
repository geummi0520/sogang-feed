// F-08 북마크 리마인더: 조회(최대 3개)와 "확인했어요"
const mongoose = require('mongoose');
const User = require('../models/User');
const Notice = require('../models/Notice');
const { HttpError } = require('../utils/httpError');
const { parseNoticeId } = require('../utils/objectId');
const { loadSources } = require('../services/sourceCatalog');
const { toListItem } = require('../services/noticeQuery');
const { LIMIT, pickReminders } = require('../algorithms/reminder');

const LIST_FIELDS = { source: 1, title: 1, date: 1, url: 1, deadlineRaw: 1, tags: 1 };

// GET /api/reminders
async function listReminders(req, res) {
  const now = new Date();
  // 원본에서 사라졌거나 공개하지 않는 공지는 건너뛰고 나머지로 3개를 채우기 위해 후보 전체를 먼저 고른다
  const due = pickReminders(req.user.bookmarks, now, Infinity);
  if (due.length === 0) return res.json({ items: [] });

  const sources = await loadSources();
  const docs = await Notice.find({ _id: { $in: due.map((r) => r.bookmark.noticeId) }, source: { $in: sources.readable } }, LIST_FIELDS).lean();
  const byId = new Map(docs.map((d) => [String(d._id), d]));
  const marked = new Set(req.user.bookmarks.map((b) => String(b.noticeId)));

  const items = due
    .filter((r) => byId.has(String(r.bookmark.noticeId)))
    .slice(0, LIMIT)
    .map((r) => ({
      ...toListItem(byId.get(String(r.bookmark.noticeId)), { sourceNames: sources.names, now, bookmarkedIds: marked }),
      savedAt: r.bookmark.savedAt,
      lastViewedAt: r.bookmark.lastViewedAt ?? null,
      lastCheckedAt: r.lastCheckedAt,
      basis: r.basis, // saved: 북마크한 지 N일 / viewed: 마지막 확인 후 N일
      days: r.days,
    }));
  res.json({ items });
}

// POST /api/reminders/:noticeId/dismiss — 북마크가 유지되는 동안 리마인더에서 제외(여러 번 눌러도 같은 결과)
async function dismissReminder(req, res) {
  const noticeId = parseNoticeId(req.params.noticeId);
  const oid = new mongoose.Types.ObjectId(noticeId);
  const r = await User.updateOne(
    { _id: req.user._id, bookmarks: { $elemMatch: { noticeId: oid, dismissedAt: null } } },
    { $set: { 'bookmarks.$.dismissedAt': new Date() } }
  );
  if (r.matchedCount === 0) {
    const has = await User.exists({ _id: req.user._id, 'bookmarks.noticeId': oid });
    if (!has) throw new HttpError(404, '북마크한 공지가 아닙니다.');
  }
  res.json({ noticeId, dismissed: true });
}

module.exports = { listReminders, dismissReminder };
