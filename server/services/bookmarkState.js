// 로그인 사용자의 북마크한 공지 ID 집합(목록·상세의 bookmarked 표시용). 비로그인이면 null.
const User = require('../models/User');

async function bookmarkedIds(req) {
  const userId = req.session?.userId;
  if (!userId) return null;
  const user = await User.findById(userId).select('bookmarks.noticeId').lean();
  if (!user) return null;
  return new Set(user.bookmarks.map((b) => String(b.noticeId)));
}

module.exports = { bookmarkedIds };
