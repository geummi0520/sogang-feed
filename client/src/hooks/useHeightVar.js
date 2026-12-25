import { useLayoutEffect } from 'react';

// 고정(fixed) 요소의 실제 높이를 CSS 변수로 내보낸다. 본문은 이 값만큼 아래에서 시작한다.
// (헤더 높이는 화면 폭·로그인 상태에 따라 달라서 숫자로 박지 않는다. 숨겨지면 0)
export function useHeightVar(ref, name) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const root = document.documentElement.style;
    const set = () => root.setProperty(name, `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      root.removeProperty(name);
    };
  }, [ref, name]);
}
