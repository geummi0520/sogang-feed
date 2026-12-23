// F-11 공개 수집 상태 계산. 내부 설정(config)·오류 상세(lastError)는 내보내지 않는다.
const DELAY_HOURS = Number(process.env.CRAWL_DELAY_HOURS) || 12; // 정기 수집 3시간 주기 기준 여유

function publicStatus(src, now = new Date()) {
  if (!src.lastSuccessAt) return 'never'; // 수집 준비 중
  if (src.lastStatus === 'error') return 'error'; // 최근 시도 실패(이전 데이터는 제공)
  const ageH = (now.getTime() - new Date(src.lastSuccessAt).getTime()) / 3600000;
  return ageH > DELAY_HOURS ? 'delayed' : 'ok';
}

function toPublicSource(src, now = new Date()) {
  return {
    id: src._id,
    name: src.name,
    status: publicStatus(src, now),
    lastSuccessAt: src.lastSuccessAt || null,
    lastAttemptAt: src.lastAttemptAt || null,
    noticeCount: src.noticeCount || 0,
  };
}

module.exports = { publicStatus, toPublicSource, DELAY_HOURS };
