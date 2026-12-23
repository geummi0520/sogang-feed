// 상태 코드를 가진 오류. errorHandler가 {"error": message}로 응답한다.
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
module.exports = { HttpError };
