import { useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell';
import PasswordInput from '../components/PasswordInput';
import { useAuth } from '../context/AuthContext';
import { ChevronRight } from '../components/Icons';

export default function LoginPage() {
  const { status, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || '/';
  const [form, setForm] = useState({ username: '', password: '', remember: false });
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
      await login(form.username, form.password, form.remember);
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
        <input id="username" autoComplete="username" maxLength={20} value={form.username} onChange={set('username')} autoCapitalize="none" spellCheck={false} />
        <label htmlFor="password">비밀번호</label>
        <PasswordInput id="password" autoComplete="current-password" maxLength={72} value={form.password} onChange={set('password')} />
        <label className="auth-check">
          <input type="checkbox" checked={form.remember} onChange={(e) => setForm((f) => ({ ...f, remember: e.target.checked }))} />
          <span className="auth-check-box" aria-hidden="true" />
          로그인 상태 유지
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="submit" className="btn btn-primary btn-block btn-lg" disabled={busy}>
          {busy ? '로그인 중…' : '로그인'}
        </button>
      </form>
      <p className="auth-links">
        <Link to="/signup" state={location.state}>회원가입</Link>
      </p>
      <Link to="/" className="auth-skip">로그인하지 않고 공지 보기 <ChevronRight width={18} height={18} /></Link>
    </AuthShell>
  );
}
