// F-11 공개 수집 상태 계산. 내부 설정(config)·오류 상세(lastError)는 내보내지 않는다.
// 기준은 "마지막 정상 수집 시각(lastSuccessAt)". 최근 시도가 실패해도 이전 데이터가 있으면 '지연'으로 보여준다
// (spec F-11: 이전 정상 데이터를 계속 제공하고 마지막 정상 업데이트 시점을 표시).
const DELAY_HOURS = Number(process.env.CRAWL_DELAY_HOURS) || 12;

function publicStatus(src, now = new Date()) {
  if (!src.lastSuccessAt) return 'never'; // 한 번도 정상 수집 못 함 → 수집 준비 중
  if (src.lastStatus === 'error') return 'delayed'; // 최근 시도 실패, 이전 데이터 제공 중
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
