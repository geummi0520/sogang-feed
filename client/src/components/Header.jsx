import { useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useHeightVar } from '../hooks/useHeightVar';
import SearchBar from './SearchBar';
import { LogoMark, UserIcon } from './Icons';
import { useAuth } from '../context/AuthContext';
import { scrollToTop } from '../utils/scroll';

export default function Header() {
  const { status } = useAuth();
  const location = useLocation();
  // 로그인 후 지금 보던 화면으로 돌아오게 현재 위치를 넘긴다
  const from = { from: location.pathname + location.search };
  const ref = useRef(null);
  useHeightVar(ref, '--header-real-h');
  return (
    <header className="header" ref={ref}>
      <div className="header-inner">
        <Link to="/" state={location.pathname === '/' ? null : { fresh: true }} className="logo" onClick={() => location.pathname === '/' && scrollToTop()}>
          <LogoMark />
          <span>서강피드</span>
        </Link>
        <SearchBar />
        <nav className="header-actions">
          {status === 'user' && (
            <Link to="/me" className="mypage-pill hide-mobile">
              <span className="mypage-avatar"><UserIcon width={18} height={18} /></span>
              마이페이지
            </Link>
          )}
          {status === 'guest' && (
            <>
              <Link to="/signup" state={from} className="btn btn-text hide-mobile">회원가입</Link>
              <Link to="/login" state={from} className="btn btn-primary hide-mobile">로그인</Link>
              <Link to="/login" state={from} className="header-login-mobile show-mobile">로그인</Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
