// F-08 북마크 리마인더 판단 (DB 접근 없음, 기준 시각 now를 인자로 받아 경계값 테스트 가능)
// 1) dismissedAt이 있으면 제외  2) 마지막 확인 = max(savedAt, lastViewedAt)
// 3) 마지막 확인부터 72시간 이상 지나면 후보  4) 마지막 확인이 오래된 순, 최대 3개
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const REMINDER_HOURS = 72;
const LIMIT = 3;

const time = (d) => (d ? new Date(d).getTime() : null);

// 마지막 확인 기준 시각과 그 근거('saved' = 북마크한 뒤 안 열어 봄, 'viewed' = 열어 본 뒤 다시 안 봄)
function lastChecked(b) {
  const saved = time(b.savedAt);
  const viewed = time(b.lastViewedAt);
  return viewed !== null && viewed > saved ? { at: viewed, basis: 'viewed' } : { at: saved, basis: 'saved' };
}

function isDue(b, now = new Date()) {
  if (b.dismissedAt) return false;
  return now.getTime() - lastChecked(b).at >= REMINDER_HOURS * HOUR_MS;
}

// 후보 전체를 오래된 순으로(limit 지정 시 앞에서 자름). days: 마지막 확인 후 지난 일수(내림)
function pickReminders(bookmarks, now = new Date(), limit = LIMIT) {
  return bookmarks
    .filter((b) => isDue(b, now))
    .map((b) => {
      const { at, basis } = lastChecked(b);
      return { bookmark: b, lastCheckedAt: new Date(at), basis, days: Math.floor((now.getTime() - at) / DAY_MS) };
    })
    .sort((a, b) => a.lastCheckedAt - b.lastCheckedAt)
    .slice(0, limit);
}

module.exports = { REMINDER_HOURS, LIMIT, lastChecked, isDue, pickReminders };
