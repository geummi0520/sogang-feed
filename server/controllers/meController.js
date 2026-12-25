// GET /api/me — 내 기본 정보(비밀번호 해시·세션 정보는 넣지 않는다)
// PUT /api/me/subscriptions — 구독 게시판 변경(F-04)
const User = require('../models/User');
const { HttpError } = require('../utils/httpError');
const { loadSources } = require('../services/sourceCatalog');

const MAX_SOURCES = 50;

function getMe(req, res) {
  const u = req.user;
  res.json({
    username: u.username,
    subscriptions: u.subscriptions,
    keywords: u.keywords,
    bookmarkCount: u.bookmarks.length,
    createdAt: u.createdAt,
  });
}

// 검증된 활성 source ID만, 중복 제거, 빈 배열 허용
async function putSubscriptions(req, res) {
  const list = req.body?.sources;
  if (!Array.isArray(list) || list.length > MAX_SOURCES || !list.every((s) => typeof s === 'string')) {
    throw new HttpError(400, 'sources는 게시판 ID 문자열 배열이어야 합니다.');
  }
  const { known } = await loadSources(); // 활성 출처만
  const unique = [...new Set(list.map((s) => s.trim()))];
  const unknown = unique.filter((s) => !known.has(s));
  if (unknown.length) throw new HttpError(400, `알 수 없는 게시판입니다: ${unknown.slice(0, 3).join(', ').slice(0, 60)}`);

  await User.updateOne({ _id: req.user._id }, { $set: { subscriptions: unique } });
  res.json({ subscriptions: unique });
}

module.exports = { getMe, putSubscriptions };
