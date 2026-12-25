import { NavLink, useLocation } from 'react-router-dom';
import { scrollToTop } from '../utils/scroll';
import { HomeIcon, UserIcon } from './Icons';

// 모바일 하단 내비게이션. 마이페이지는 비로그인이면 로그인 화면으로 보낸다.
export default function BottomNav() {
  const { pathname } = useLocation();
  return (
    <nav className="bottom-nav" aria-label="하단 메뉴">
      <NavLink to="/" end state={pathname === '/' ? null : { fresh: true }} className="bottom-nav-item" onClick={() => pathname === '/' && scrollToTop()}>
        <HomeIcon />
        <span>홈</span>
      </NavLink>
      <NavLink to="/me" className="bottom-nav-item">
        <UserIcon />
        <span>마이페이지</span>
      </NavLink>
    </nav>
  );
}
