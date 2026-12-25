import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

// 마이페이지: 지금은 계정 정보와 로그아웃만. 구독·키워드·북마크는 F-04·F-09·F-07에서 추가.
export default function MyPage() {
  const { status, me, logout } = useAuth();
  const [busy, setBusy] = useState(false);

  if (status === 'loading') return <main className="page narrow" aria-busy="true" />;
  // 로그아웃 직후에는 홈으로, 처음부터 비로그인이면 로그인 화면으로
  if (status === 'guest') return busy ? <Navigate to="/" replace /> : <Navigate to="/login" replace state={{ from: '/me' }} />;

  async function onLogout() {
    setBusy(true);
    await logout().catch(() => {});
  }

  return (
    <main className="page narrow">
      <section className="card">
        <div className="card-head">
          <h2>마이페이지</h2>
        </div>
        <dl className="meta">
          <dt>아이디</dt>
          <dd>{me.username}</dd>
          <dt>구독 게시판</dt>
          <dd>{me.subscriptions.length}개</dd>
          <dt>관심 키워드</dt>
          <dd>{me.keywords.length ? me.keywords.join(', ') : '없음'}</dd>
          <dt>북마크</dt>
          <dd>{me.bookmarkCount}개</dd>
        </dl>
        <button type="button" className="btn btn-outline" onClick={onLogout} disabled={busy}>
          {busy ? '로그아웃 중…' : '로그아웃'}
        </button>
      </section>
    </main>
  );
}
