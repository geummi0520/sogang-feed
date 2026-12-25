import { Link, useNavigate } from 'react-router-dom';
import { ChevronLeft, LogoMark } from './Icons';
import { sourceMeta } from '../utils/sourceMeta';

const BOARDS = ['academic', 'onestop', 'scholarship', 'story', 'event', 'student', 'computing'];

// 로그인·회원가입 공통 틀(시안: 왼쪽 소개 + 오른쪽 폼 카드, 모바일은 1열)
export default function AuthShell({ children }) {
  const navigate = useNavigate();
  const back = () => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'));
  return (
    <div className="auth">
      <button type="button" className="auth-back show-mobile" onClick={back} aria-label="뒤로">
        <ChevronLeft width={26} height={26} />
      </button>
      <section className="auth-hero">
        <Link to="/" className="logo auth-logo">
          <LogoMark />
          <span>서강피드</span>
        </Link>
        <h1>흩어진 학교 공지,<br />한곳에서 놓치지 마세요</h1>
        <p className="hide-mobile">
          학사공지, OneStop, 장학공지, 서강스토리, 행사·특강, 학생지원, 소프트웨어융합대학 게시판을 모아 보고 검색하세요. 북마크한 공지는 잊지 않게 다시 알려 드려요.
        </p>
        <p className="show-mobile">학사·장학·OneStop 등 여러 게시판을 모아 보고, 북마크한 공지를 다시 챙겨 드려요.</p>
        <ul className="auth-boards hide-mobile">
          {BOARDS.map((id) => {
            const m = sourceMeta(id);
            return <li key={id} className={`badge tone-${m.tone}`}>{m.label}</li>;
          })}
        </ul>
      </section>
      <section className="auth-card">{children}</section>
    </div>
  );
}
