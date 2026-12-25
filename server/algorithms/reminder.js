// F-08 북마크 리마인더 판단 (DB 접근 없음, 기준 시각 now를 인자로 받아 경계값 테스트 가능)
// 1) dismissedAt이 있으면 제외  2) 마지막 확인 = max(savedAt, lastViewedAt)
// 3) 후보
//    - 마감 임박(kind 'deadline'): 마감까지 7일 이내(아직 안 지남) + 마지막 확인 후 24시간 이상
//    - 미열람(kind 'stale'): 마지막 확인 후 72시간 이상 (마감이 지난 공지도 숨기지 않음, 화면에 "마감됨")
// 4) 마감 임박을 먼저(마감 빠른 순), 그다음 미열람(마지막 확인이 오래된 순), 최대 3개
// 북마크 b에는 공지의 마감 시각 b.deadline(없으면 null)을 붙여서 넘긴다.
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const REMINDER_HOURS = 72;
const URGENT_DAYS = 7;
const URGENT_CHECK_HOURS = 24;
const LIMIT = 3;

const time = (d) => (d ? new Date(d).getTime() : null);

// 마지막 확인 기준 시각과 그 근거('saved' = 북마크한 뒤 안 열어 봄, 'viewed' = 열어 본 뒤 다시 안 봄)
function lastChecked(b) {
  const saved = time(b.savedAt);
  const viewed = time(b.lastViewedAt);
  return viewed !== null && viewed > saved ? { at: viewed, basis: 'viewed' } : { at: saved, basis: 'saved' };
}

function isUrgent(b, now = new Date()) {
  const dl = time(b.deadline);
  if (b.dismissedAt || dl === null) return false;
  const left = dl - now.getTime();
  return left >= 0 && left <= URGENT_DAYS * DAY_MS && now.getTime() - lastChecked(b).at >= URGENT_CHECK_HOURS * HOUR_MS;
}

function isDue(b, now = new Date()) {
  if (b.dismissedAt) return false;
  return isUrgent(b, now) || now.getTime() - lastChecked(b).at >= REMINDER_HOURS * HOUR_MS;
}

// days: 마지막 확인 후 지난 일수(내림)
function pickReminders(bookmarks, now = new Date(), limit = LIMIT) {
  return bookmarks
    .filter((b) => isDue(b, now))
    .map((b) => {
      const { at, basis } = lastChecked(b);
      return { bookmark: b, kind: isUrgent(b, now) ? 'deadline' : 'stale', lastCheckedAt: new Date(at), basis, days: Math.floor((now.getTime() - at) / DAY_MS) };
    })
    .sort((a, b) => {
      if (a.kind !== b.kind) return a.kind === 'deadline' ? -1 : 1;
      if (a.kind === 'deadline') return time(a.bookmark.deadline) - time(b.bookmark.deadline) || a.lastCheckedAt - b.lastCheckedAt;
      return a.lastCheckedAt - b.lastCheckedAt;
    })
    .slice(0, limit);
}

module.exports = { REMINDER_HOURS, URGENT_DAYS, URGENT_CHECK_HOURS, LIMIT, lastChecked, isUrgent, isDue, pickReminders };
