// 공개 가능한 출처 목록 (enabled). 9개뿐이라 요청마다 조회해도 충분히 가볍다.
const Source = require('../models/Source');

async function loadSources() {
  const list = await Source.find({ enabled: true }, { config: 0, lastError: 0 }).sort({ _id: 1 }).lean();
  return {
    list,
    known: new Set(list.map((s) => s._id)),
    // 한 번도 정상 수집하지 못한 출처는 공지 조회 대상에서 제외(F-11)
    readable: list.filter((s) => s.lastSuccessAt).map((s) => s._id),
    names: new Map(list.map((s) => [s._id, s.name])),
  };
}

module.exports = { loadSources };
