// 간단한 IP별 요청 제한(메모리, 단일 인스턴스용). 로그인·회원가입 남용 방지(spec F-03).
const { HttpError } = require('../utils/httpError');

function rateLimit({ windowMs, max, message }) {
  const hits = new Map(); // key → { count, resetAt }
  setInterval(() => {
    const now = Date.now();
    for (const [k, v] of hits) if (v.resetAt <= now) hits.delete(k);
  }, windowMs).unref();

  return (req, res, next) => {
    const now = Date.now();
    const key = req.ip;
    let hit = hits.get(key);
    if (!hit || hit.resetAt <= now) {
      hit = { count: 0, resetAt: now + windowMs };
      hits.set(key, hit);
    }
    hit.count += 1;
    if (hit.count > max) {
      res.set('Retry-After', String(Math.ceil((hit.resetAt - now) / 1000)));
      return next(new HttpError(429, message));
    }
    next();
  };
}

module.exports = { rateLimit };
