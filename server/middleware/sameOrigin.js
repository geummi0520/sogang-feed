// 상태를 바꾸는 요청(POST/PUT/DELETE)은 같은 출처에서 온 것만 받는다(spec 9장, CSRF 완화).
// Origin 헤더가 없으면(서버 간 호출·curl) 통과시키고, 있으면 Host와 같아야 한다.
const { HttpError } = require('../utils/httpError');

const SAFE = new Set(['GET', 'HEAD', 'OPTIONS']);

function sameOrigin(req, res, next) {
  if (SAFE.has(req.method)) return next();
  const origin = req.get('origin');
  if (!origin) return next();
  let host;
  try {
    host = new URL(origin).host;
  } catch {
    return next(new HttpError(403, '허용되지 않은 요청입니다.'));
  }
  if (host !== req.get('host')) return next(new HttpError(403, '허용되지 않은 요청입니다.'));
  next();
}

module.exports = { sameOrigin };
