// GET /api/me — 내 기본 정보(비밀번호 해시·세션 정보는 넣지 않는다)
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

module.exports = { getMe };
