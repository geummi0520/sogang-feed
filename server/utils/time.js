// 한국시간(KST, UTC+9) 기준 날짜 처리
const KST_OFFSET_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

// Date -> "YYYY-MM-DD" (KST)
function kstDateString(date) {
  return new Date(date.getTime() + KST_OFFSET_MS).toISOString().slice(0, 10);
}

module.exports = { KST_OFFSET_MS, DAY_MS, kstDateString };
