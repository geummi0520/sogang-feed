// 회원가입·로그인 입력 검증(서버 측). 통과하면 정규화된 값을, 아니면 HttpError(400)를 던진다.
const { HttpError } = require('../utils/httpError');

const USERNAME_RE = /^[a-z0-9]{4,20}$/;
const PASSWORD_MIN = 8;
const PASSWORD_MAX_BYTES = 72; // bcrypt는 72바이트까지만 사용

function readCredentials(body, { strict }) {
  const { username, password } = body || {};
  if (typeof username !== 'string' || typeof password !== 'string') {
    throw new HttpError(400, '아이디와 비밀번호를 입력해 주세요.');
  }
  const name = username.trim().toLowerCase();
  if (!name || !password) throw new HttpError(400, '아이디와 비밀번호를 입력해 주세요.');
  // 로그인에서는 형식 오류도 일반 실패와 같은 길이 제한만 둔다(계정 존재 여부를 드러내지 않음)
  if (name.length > 20 || Buffer.byteLength(password) > PASSWORD_MAX_BYTES) {
    throw new HttpError(400, strict ? '아이디는 20자, 비밀번호는 72바이트 이하로 입력해 주세요.' : '아이디 또는 비밀번호가 올바르지 않아요.');
  }
  if (strict) {
    if (!USERNAME_RE.test(name)) throw new HttpError(400, '아이디는 영문 소문자와 숫자로 4~20자여야 해요.');
    if (password.length < PASSWORD_MIN) throw new HttpError(400, `비밀번호는 ${PASSWORD_MIN}자 이상이어야 해요.`);
  }
  return { username: name, password };
}

module.exports = { readCredentials, USERNAME_RE, PASSWORD_MIN };
