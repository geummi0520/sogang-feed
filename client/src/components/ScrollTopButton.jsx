import { useEffect, useState } from 'react';
import { scrollToTop } from '../utils/scroll';

// 모바일·태블릿: 목록 시작 위치를 지나 내려가면 오른쪽 아래에 "맨 위로" 버튼(데스크톱은 CSS로 숨김)
export default function ScrollTopButton({ targetRef }) {
  const [show, setShow] = useState(false);

  useEffect(() => {
    let frame = 0;
    const check = () => {
      frame = 0;
      const el = targetRef.current;
      const header = document.querySelector('.header')?.offsetHeight ?? 0;
      // 목록 카드의 윗부분이 헤더 위로 지나갔으면 표시
      setShow(el ? el.getBoundingClientRect().top < header : window.scrollY > 600);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(check);
    };
    check();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [targetRef]);

  return (
    <button
      type="button"
      className={`scroll-top${show ? ' is-visible' : ''}`}
      onClick={scrollToTop}
      aria-label="맨 위로"
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d="M12 19V5M5 12l7-7 7 7" />
      </svg>
    </button>
  );
}
