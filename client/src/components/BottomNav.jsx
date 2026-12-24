import { NavLink } from 'react-router-dom';
import { HomeIcon, UserIcon } from './Icons';

// 모바일 하단 내비게이션. 북마크·마이페이지는 로그인 기능과 함께 연결.
export default function BottomNav() {
  return (
    <nav className="bottom-nav" aria-label="하단 메뉴">
      <NavLink to="/" end className="bottom-nav-item">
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
