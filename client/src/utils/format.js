const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

// "2026-12-24" → "2026.12.24"
export function formatDate(ymd) {
  return ymd ? ymd.replaceAll('-', '.') : '';
}

// "2026-12-24" → "2026.12.24 (목)"  (서버가 KST 날짜 문자열을 준다)
export function formatDateWithWeekday(ymd) {
  if (!ymd) return '';
  const [y, m, d] = ymd.split('-').map(Number);
  return `${formatDate(ymd)} (${WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})`;
}

// ISO 시각 → "12/25 14:00" (한국 시간)
export function formatKstShort(iso) {
  if (!iso) return '';
  const parts = new Intl.DateTimeFormat('ko-KR', {
    timeZone: 'Asia/Seoul', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).formatToParts(new Date(iso));
  const get = (t) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('month')}/${get('day')} ${get('hour')}:${get('minute')}`;
}

export const STATUS_TEXT = { ok: '정상', delayed: '지연', error: '실패', never: '수집 전' };

export const PERIODS = [
  { value: '7d', label: '1주', long: '최근 1주' },
  { value: '30d', label: '1달', long: '최근 1달' },
  { value: 'all', label: '전체', long: '전체 기간' },
];
export const DEFAULT_PERIOD = '30d';
export const periodLabel = (v) => PERIODS.find((p) => p.value === v)?.long ?? '';

export function hostOf(url) {
  try {
    return new URL(url).host;
  } catch {
    return '';
  }
}
