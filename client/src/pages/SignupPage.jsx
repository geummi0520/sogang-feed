import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';

const USERNAME_RE = /^[a-z0-9]{4,20}$/;

// 화면에서 먼저 안내하고, 최종 검증은 서버가 한다.
function validate({ username, password, confirm }) {
  const name = username.trim().toLowerCase();
  if (!USERNAME_RE.test(name)) return { field: 'username', msg: '아이디는 영문 소문자와 숫자로 4~20자여야 해요.' };
  if (password.length < 8) return { field: 'password', msg: '비밀번호는 8자 이상이어야 해요.' };
  if (new TextEncoder().encode(password).length > 72) return { field: 'password', msg: '비밀번호가 너무 길어요.' };
  if (password !== confirm) return { field: 'confirm', msg: '비밀번호가 서로 달라요.' };
  return null;
}

export default function SignupPage() {
  const { status, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ username: '', password: '', confirm: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  if (status === 'user') return <Navigate to={from} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    const v = validate(form);
    if (v) {
      setError(v);
      document.getElementById(v.field)?.focus();
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signup(form.username.trim().toLowerCase(), form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError({ field: err.status === 409 ? 'username' : null, msg: err.message });
      setBusy(false);
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const invalid = (k) => (error?.field === k ? { 'aria-invalid': true, 'aria-describedby': 'form-error' } : {});

  return (
    <AuthShell>
      <h2>회원가입</h2>
      <p className="auth-note">학교 아이디가 아닌, 서강피드에서만 쓸 아이디를 만들어 주세요.</p>
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <label htmlFor="username">아이디</label>
        <input id="username" autoComplete="username" placeholder="영문 소문자·숫자 4~20자" maxLength={20} value={form.username} onChange={set('username')} autoCapitalize="none" spellCheck={false} {...invalid('username')} />
        <label htmlFor="password">비밀번호</label>
        <PasswordInput id="password" autoComplete="new-password" placeholder="8자 이상" maxLength={72} value={form.password} onChange={set('password')} {...invalid('password')} />
        <label htmlFor="confirm">비밀번호 확인</label>
        <PasswordInput id="confirm" autoComplete="new-password" placeholder="비밀번호 다시 입력" maxLength={72} value={form.confirm} onChange={set('confirm')} {...invalid('confirm')} />
        {error && <p className="form-error" id="form-error" role="alert">{error.msg}</p>}
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? '가입하는 중…' : '가입하기'}
        </button>
      </form>
      <p className="auth-switch">
        이미 계정이 있으신가요? <Link to="/login" state={location.state}>로그인</Link>
      </p>
      <Link to="/" className="auth-skip">로그인 없이 둘러보기</Link>
    </AuthShell>
  );
}
