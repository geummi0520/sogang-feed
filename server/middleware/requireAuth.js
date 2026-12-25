// 세션의 사용자 ID로 사용자를 불러온다. 클라이언트가 보낸 사용자 ID는 쓰지 않는다(spec 6장).
const User = require('../models/User');
const { HttpError } = require('../utils/httpError');

async function requireAuth(req, res, next) {
  const userId = req.session?.userId;
  if (!userId) return next(new HttpError(401, '로그인이 필요합니다.'));
  const user = await User.findById(userId).select('-passwordHash').lean();
  if (!user) {
    // 계정이 사라진 세션은 정리
    await new Promise((r) => req.session.destroy(() => r()));
    return next(new HttpError(401, '로그인이 필요합니다.'));
  }
  req.user = user;
  next();
}

module.exports = { requireAuth };
