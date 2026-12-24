import { Link } from 'react-router-dom';

// 로그인·회원가입·마이페이지 자리(F-03, F-04, F-07, F-09에서 구현).
export default function PlaceholderPage({ title, desc = '이 화면은 곧 열려요.' }) {
  return (
    <main className="page narrow">
      <section className="card state-box">
        <p className="state-title">{title}</p>
        <p className="state-desc">{desc}</p>
        <Link to="/" className="btn btn-primary">홈으로</Link>
      </section>
    </main>
  );
}
