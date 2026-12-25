import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, LogoMark } from './Icons';

// 로그인·회원가입 공통 틀(시안): 가운데 카드 한 장(로고 + 한 줄 소개 + 폼), 카드 아래 저작권 표기.
// 모바일은 카드 없이 흰 배경 전체 화면 + 왼쪽 위 뒤로 버튼.
export default function AuthShell({ children }) {
  const navigate = useNavigate();
  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));
  return (
    <div className="auth">
      <button type="button" className="auth-back show-mobile" onClick={back} aria-label="뒤로">
        <ChevronLeft width={26} height={26} />
      </button>
      <div className="auth-wrap">
        <section className="auth-card">
          <Link to="/" className="logo auth-logo">
            <LogoMark />
            <span>서강피드</span>
          </Link>
          <p className="auth-tagline">흩어진 서강대학교 공지를 한 곳에서 편하게 모아 보세요.</p>
          {children}
        </section>
        <p className="auth-copy hide-mobile">© 2026 서강피드</p>
      </div>
    </div>
  );
}
