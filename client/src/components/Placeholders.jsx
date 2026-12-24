import { Link } from 'react-router-dom';
import { BellIcon } from './Icons';

// 로그인 전 안내 배너. 로그인 기능(F-03)을 붙이면 로그인 상태에서는 리마인더(F-08)로 바뀐다.
export function LoginBanner() {
  return (
    <section className="card login-banner">
      <span className="bell"><BellIcon /></span>
      <div className="login-banner-text">
        <h2>로그인하면 북마크와 추천을 받을 수 있어요</h2>
        <p>관심 키워드와 구독 게시판에 맞춰 공지를 추천하고, 북마크한 공지도 다시 챙겨 드려요.</p>
      </div>
      <div className="login-banner-actions">
        <Link to="/login" className="btn btn-primary">로그인</Link>
        <Link to="/signup" className="btn btn-outline">회원가입</Link>
      </div>
    </section>
  );
}

// 북마크 리마인더(F-08) 자리. 로그인·북마크 기능 이후 연결.
export function ReminderSlot() {
  return null;
}

// 맞춤 추천(F-10) 자리.
export function RecommendSlot() {
  return (
    <section className="card side-card">
      <div className="card-head">
        <h2>추천 공지</h2>
        <span className="card-meta">관심 키워드·구독 기반</span>
      </div>
      <p className="side-empty">로그인하고 관심 키워드를 등록하면 맞춤 공지를 추천해 드려요.</p>
    </section>
  );
}
