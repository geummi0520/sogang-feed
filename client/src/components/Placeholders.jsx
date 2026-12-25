import { Link, useLocation } from 'react-router-dom';
import { BellIcon } from './Icons';

// 로그인 전 안내 배너. 로그인하면 이 자리에 리마인더(F-08)가 보인다.
export function LoginBanner() {
  const location = useLocation();
  const from = { from: location.pathname + location.search };
  return (
    <section className="card login-banner">
      <span className="bell"><BellIcon /></span>
      <div className="login-banner-text">
        <h2>로그인하면 북마크와 추천을 받을 수 있어요</h2>
        <p>관심 키워드와 구독 게시판에 맞춰 공지를 추천하고, 북마크한 공지도 다시 챙겨 드려요.</p>
      </div>
      <div className="login-banner-actions">
        <Link to="/signup" state={from} className="btn btn-outline">회원가입</Link>
        <Link to="/login" state={from} className="btn btn-primary">로그인</Link>
      </div>
    </section>
  );
}
