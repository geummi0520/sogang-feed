// /api 아래 없는 경로 -> 404 JSON
function apiNotFound(req, res) {
  res.status(404).json({ error: '없는 API입니다.' });
}

// 모든 오류를 {"error": "메시지"}로. 500은 내부 정보를 숨기고 서버 로그에만 남긴다.
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500;
  if (status >= 500) {
    console.error(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`, err);
    return res.status(status).json({ error: '서버 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.' });
  }
  // body-parser 등 라이브러리 4xx는 메시지를 일반화
  const message = err.expose === false || !err.message || err.type ? '잘못된 요청입니다.' : err.message;
  res.status(status).json({ error: message });
}

module.exports = { apiNotFound, errorHandler };
