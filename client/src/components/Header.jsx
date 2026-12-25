import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useHeightVar } from '../hooks/useHeightVar';
import SearchBar from './SearchBar';
import { ChevronLeft, LogoMark, UserIcon } from './Icons';
import { useAuth } from '../context/AuthContext';
import { scrollToTop } from '../utils/scroll';

// 한 줄 헤더: 로고(데스크톱은 서비스 이름도) + 검색바 + 프로필(데스크톱은 마이페이지 알약·로그인 버튼, 그 아래 폭은 아이콘)
// 모바일에서 검색창을 탭하면 로고 자리에 뒤로 버튼이 나오고 프로필 아이콘은 숨긴다(검색 모드)
export default function Header() {
  const { status } = useAuth();
  const location = useLocation();
  const ref = useRef(null);
  const [searching, setSearching] = useState(false);
  useHeightVar(ref, '--header-real-h');
  const user = status === 'user';
  // 로그인 후 지금 보던 화면으로 돌아오게 현재 위치를 넘긴다
  const from = { from: location.pathname + location.search };
  return (
    <header className={`header${searching ? ' is-searching' : ''}`} ref={ref}>
      <div className="header-inner">
        <button type="button" className="header-back" aria-label="검색 닫기" onClick={() => setSearching(false)}>
          <ChevronLeft width={26} height={26} />
        </button>
        <Link to="/" state={location.pathname === '/' ? null : { fresh: true }} className="logo" aria-label="서강피드 홈" onClick={() => location.pathname === '/' && scrollToTop()}>
          <LogoMark />
          <span className="logo-text">서강피드</span>
        </Link>
        <SearchBar open={searching} onOpenChange={setSearching} />
        {/* 데스크톱(1024px 이상): 기존처럼 "마이페이지" 알약 / 로그아웃이면 회원가입·로그인 버튼 */}
        <nav className="header-actions">
          {user && (
            <Link to="/me" className="mypage-pill">
              <span className="mypage-avatar"><UserIcon width={18} height={18} /></span>
              마이페이지
            </Link>
          )}
          {status === 'guest' && (
            <>
              <Link to="/signup" state={from} className="btn btn-text">회원가입</Link>
              <Link to="/login" state={from} className="btn btn-primary">로그인</Link>
            </>
          )}
        </nav>
        {/* 모바일·태블릿: 프로필 아이콘 */}
        <Link
          to={user ? '/me' : '/login'}
          state={user ? null : from}
          className="header-profile"
          aria-label={user ? '마이페이지' : '로그인'}
          title={user ? '마이페이지' : '로그인'}
        >
          <UserIcon width={26} height={26} />
        </Link>
      </div>
    </header>
  );
}
