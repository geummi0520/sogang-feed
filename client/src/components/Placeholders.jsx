import { Link, useLocation } from 'react-router-dom';
import { BellIcon } from './Icons';

// 로그인 전 안내 배너. 로그인 기능(F-03)을 붙이면 로그인 상태에서는 리마인더(F-08)로 바뀐다.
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

// 북마크 리마인더(F-08) 자리. 로그인·북마크 기능 이후 연결.
export function ReminderSlot() {
  return null;
}

// 데스크톱 오른쪽 추천 요약(F-10). 로그인하면 추천 상위 3개, 전체는 '추천' 탭에서.
export function RecommendSlot({ loggedIn, rec, onMore }) {
  const data = rec?.data;
  const personalized = data?.mode === 'personalized';
  return (
    <section className="card side-card">
      <div className="card-head">
        <h2>{loggedIn && data && !personalized ? '최근 공지' : '추천 공지'}</h2>
        <span className="card-meta">{personalized ? '키워드·북마크·구독 기반' : ''}</span>
      </div>
      {!loggedIn ? (
        <p className="side-empty">로그인하고 관심 키워드를 등록하면 맞춤 공지를 추천해 드려요.</p>
      ) : !data ? (
        <p className="side-empty">{rec?.status === 'error' ? '추천을 불러오지 못했어요.' : '불러오는 중…'}</p>
      ) : (
        <>
          {!personalized && <p className="side-empty side-note">관심 키워드를 등록하거나 공지를 북마크하면 맞춤 추천으로 바뀌어요.</p>}
          <ul className="side-rec">
            {data.items.slice(0, 3).map((n) => (
              <li key={n.id}>
                <Link to={`/notices/${n.id}`}>
                  <span className="side-rec-title">{n.title}</span>
                  {personalized && n.reasons[0] && <span className="side-rec-reason">{n.reasons[0]}</span>}
                </Link>
              </li>
            ))}
          </ul>
          <button type="button" className="side-more" onClick={onMore}>추천 전체 보기</button>
        </>
      )}
    </section>
  );
}
