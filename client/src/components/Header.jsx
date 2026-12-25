import { useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useHeightVar } from '../hooks/useHeightVar';
import SearchBar from './SearchBar';
import { ChevronLeft, LogoMark, UserIcon } from './Icons';
import { useAuth } from '../context/AuthContext';
import { scrollToTop } from '../utils/scroll';

// 한 줄 헤더: 로고(데스크톱은 서비스 이름도) + 검색바 + 프로필 아이콘
// 모바일에서 검색창을 탭하면 로고 자리에 뒤로 버튼이 나오고 프로필 아이콘은 숨긴다(검색 모드)
export default function Header() {
  const { status } = useAuth();
  const location = useLocation();
  const ref = useRef(null);
  const [searching, setSearching] = useState(false);
  useHeightVar(ref, '--header-real-h');
  const user = status === 'user';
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
        <Link
          to={user ? '/me' : '/login'}
          state={user ? null : { from: location.pathname + location.search }}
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
