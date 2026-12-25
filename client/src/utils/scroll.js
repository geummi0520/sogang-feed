// 스크롤 이동 공통: 동작 줄이기 설정이면 즉시 이동
const reduceMotion = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const behavior = () => (reduceMotion() ? 'auto' : 'smooth');

// 페이지 맨 위로(이미 맨 위면 아무것도 안 함)
export function scrollToTop() {
  if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: behavior() });
}

// 요소의 시작 위치로. 고정 헤더에 가리지 않게 헤더 높이만큼 띄운다.
// 이미 그 위치보다 위에 있으면(요소가 화면에 보이면) 움직이지 않는다.
export function scrollToElement(el, gap = 12) {
  if (!el) return;
  const header = document.querySelector('.header');
  const offset = (header?.offsetHeight ?? 0) + gap;
  const top = el.getBoundingClientRect().top + window.scrollY - offset;
  if (window.scrollY > top) window.scrollTo({ top: Math.max(0, top), behavior: behavior() });
}
