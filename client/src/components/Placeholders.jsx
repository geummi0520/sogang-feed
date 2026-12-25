import { Link, useLocation } from "react-router-dom";
import { BellIcon } from "./Icons";

// 로그인 전 안내 배너. 로그인하면 이 자리에 리마인더(F-08)가 보인다.
export function LoginBanner() {
  const location = useLocation();
  const from = { from: location.pathname + location.search };
  return (
    <>
    {/* 모바일: 한 줄짜리 작은 배너 */}
    <section className="login-banner-m" aria-label="로그인 안내">
      <p>
        로그인하고 <b>북마크·추천</b> 등 더 많은 기능 이용하기
      </p>
      <Link to="/login" state={from} className="btn btn-primary">
        로그인
      </Link>
    </section>
    <section className="card login-banner">
      <span className="bell">
        <BellIcon />
      </span>
      <div className="login-banner-text">
        <h2>로그인하고 더 많은 기능 이용하기</h2>
        <p>
          관심사에 맞는 공지를 추천받고, 북마크한 공지도 놓치지 않도록 리마인드
          받을 수 있어요.
        </p>
      </div>
      <div className="login-banner-actions">
        <Link to="/signup" state={from} className="btn btn-outline">
          회원가입
        </Link>
        <Link to="/login" state={from} className="btn btn-primary">
          로그인
        </Link>
      </div>
    </section>
    </>
  );
}
