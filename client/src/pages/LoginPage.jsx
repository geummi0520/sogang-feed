import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';

export default function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (status === 'user') return <Navigate to={from} replace />;

  async function onSubmit(e) {
    e.preventDefault();
    if (!form.username.trim() || !form.password) {
      setError('아이디와 비밀번호를 입력해 주세요.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      await login(form.username, form.password);
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  }

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  return (
    <AuthShell>
      <h2>로그인</h2>
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <label htmlFor="username">아이디</label>
        <input id="username" autoComplete="username" placeholder="아이디 입력" maxLength={20} value={form.username} onChange={set('username')} autoCapitalize="none" spellCheck={false} />
        <label htmlFor="password">비밀번호</label>
        <PasswordInput id="password" autoComplete="current-password" placeholder="비밀번호 입력" maxLength={72} value={form.password} onChange={set('password')} />
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? '로그인 중…' : '로그인'}
        </button>
      </form>
      <p className="auth-switch">
        아직 계정이 없으신가요? <Link to="/signup" state={location.state}>회원가입</Link>
      </p>
      <Link to="/" className="auth-skip">로그인 없이 둘러보기</Link>
    </AuthShell>
  );
}
