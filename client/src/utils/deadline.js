// 마감 배지 상태(spec F-08). deadline: 서버가 계산한 마감 시각(ISO 문자열) / now: 기준 시각(ms 또는 Date)
// - 지났으면 "마감됨"(회색)  - 한국 날짜로 오늘이면 "오늘 마감"
// - 1~7일 남으면 "D-n"  - 8일 이상이면 "M/D 마감"  (지나지 않은 마감은 모두 같은 빨간 배지)
const KST_MS = 9 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const kstDay = (t) => Math.floor((t + KST_MS) / DAY_MS);

export function deadlineStatus(deadline, now = Date.now()) {
  if (!deadline) return null;
  const t = new Date(deadline).getTime();
  if (Number.isNaN(t)) return null;
  const n = typeof now === 'number' ? now : new Date(now).getTime();
  if (t < n) return { kind: 'closed', label: '마감됨', closed: true };
  const days = kstDay(t) - kstDay(n);
  if (days === 0) return { kind: 'today', label: '오늘 마감', closed: false };
  if (days <= 7) return { kind: 'soon', label: `D-${days}`, closed: false };
  const d = new Date(t + KST_MS);
  return { kind: 'later', label: `${d.getUTCMonth() + 1}/${d.getUTCDate()} 마감`, closed: false };
}

// 마감 시각 → "12/28 17:00 마감" (한국 시간, 날짜만 있으면(23:59:59) 시각 생략)
export function deadlineDateText(deadline) {
  if (!deadline) return '';
  const t = new Date(deadline).getTime();
  if (Number.isNaN(t)) return '';
  const d = new Date(t + KST_MS);
  const hm = d.getUTCSeconds() === 59 ? '' : ` ${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}${hm} 마감`;
}
