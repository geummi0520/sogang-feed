import { Link } from 'react-router-dom';
import SearchBar from './SearchBar';
import { LogoMark } from './Icons';

// 로그인 연결 전: 회원가입·로그인 버튼은 자리만(F-03에서 연결).
export default function Header() {
  return (
    <header className="header">
      <div className="header-inner">
        <Link to="/" className="logo">
          <LogoMark />
          <span>서강피드</span>
        </Link>
        <SearchBar />
        <nav className="header-actions">
          <Link to="/signup" className="btn btn-text hide-mobile">회원가입</Link>
          <Link to="/login" className="btn btn-primary hide-mobile">로그인</Link>
          <Link to="/login" className="header-login-mobile show-mobile">로그인</Link>
        </nav>
      </div>
    </header>
  );
}
