// 경로 파라미터의 ObjectId 검증(24자리 16진수만). 아니면 400.
const { HttpError } = require('./httpError');

function parseNoticeId(id) {
  if (typeof id !== 'string' || !/^[0-9a-f]{24}$/i.test(id)) throw new HttpError(400, '잘못된 공지 ID입니다.');
  return id.toLowerCase();
}

module.exports = { parseNoticeId };
