import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import AuthShell from "../components/AuthShell";
import PasswordInput from "../components/PasswordInput";
import { useAuth } from "../context/AuthContext";
import { checkUsername } from "../services/api";
import { CheckIcon } from "../components/Icons";

const USERNAME_RE = /^[a-z0-9]{4,20}$/;
const USERNAME_RULE =
  "아이디는 4~20자로 영문 소문자, 숫자만 사용할 수 있습니다.";

// 화면에서 먼저 안내하고, 최종 검증은 서버가 한다.
function validate({ username, password, confirm }) {
  const name = username.trim().toLowerCase();
  if (!USERNAME_RE.test(name)) return { field: "username", msg: USERNAME_RULE };
  if (password.length < 8)
    return { field: "password", msg: "비밀번호는 8자 이상으로 설정해 주세요." };
  if (new TextEncoder().encode(password).length > 72)
    return { field: "password", msg: "비밀번호는 72자 이하로 설정해주세요." };
  if (password !== confirm)
    return { field: "confirm", msg: "비밀번호가 일치하지 않습니다." };
  return null;
}

export default function SignupPage() {
  const { status, signup } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from || "/";
  const [form, setForm] = useState({ username: "", password: "", confirm: "" });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  // 중복 확인 결과: { name, ok, msg } — 아이디를 고치면 지운다. 가입 시 서버가 다시 확인하므로 필수는 아님.
  const [check, setCheck] = useState(null);
  const [checking, setChecking] = useState(false);

  if (status === "user") return <Navigate to={from} replace />;

  async function onCheck() {
    const name = form.username.trim().toLowerCase();
    if (!USERNAME_RE.test(name)) {
      setCheck({ name, ok: false, msg: USERNAME_RULE });
      return;
    }
    setChecking(true);
    try {
      const r = await checkUsername(name);
      setCheck({
        name,
        ok: r.available,
        msg: r.available
          ? "사용 가능한 아이디입니다."
          : "이미 사용 중인 아이디입니다.",
      });
    } catch (err) {
      setCheck({ name, ok: false, msg: err.message });
    } finally {
      setChecking(false);
    }
  }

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
      setError({
        field: err.status === 409 ? "username" : null,
        msg: err.message,
      });
      setBusy(false);
    }
  }

  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    if (k === "username") setCheck(null);
  };
  const invalid = (k) =>
    error?.field === k
      ? { "aria-invalid": true, "aria-describedby": "form-error" }
      : {};

  return (
    <AuthShell>
      <h2>회원가입</h2>
      <form className="auth-form" onSubmit={onSubmit} noValidate>
        <label htmlFor="username">아이디</label>
        <div className="auth-id-row">
          <input
            id="username"
            autoComplete="username"
            placeholder="영문 소문자·숫자 4~20자"
            maxLength={20}
            value={form.username}
            onChange={set("username")}
            autoCapitalize="none"
            spellCheck={false}
            {...invalid("username")}
          />
          <button
            type="button"
            className="btn btn-outline auth-id-check"
            onClick={onCheck}
            disabled={checking || !form.username.trim()}
          >
            {checking ? "확인 중…" : "중복 확인"}
          </button>
        </div>
        {check && (
          <p
            className={`field-hint ${check.ok ? "is-ok" : "is-bad"}`}
            role="status"
          >
            {check.ok && <CheckIcon width={16} height={16} />}
            {check.msg}
          </p>
        )}
        <label htmlFor="password">비밀번호</label>
        <PasswordInput
          id="password"
          autoComplete="new-password"
          maxLength={72}
          value={form.password}
          onChange={set("password")}
          {...invalid("password")}
        />
        <p className="field-hint">8자 이상으로 설정해 주세요</p>
        <label htmlFor="confirm">비밀번호 확인</label>
        <PasswordInput
          id="confirm"
          autoComplete="new-password"
          maxLength={72}
          value={form.confirm}
          onChange={set("confirm")}
          {...invalid("confirm")}
        />
        {error && (
          <p className="form-error" id="form-error" role="alert">
            {error.msg}
          </p>
        )}
        <button
          type="submit"
          className="btn btn-primary btn-block btn-lg"
          disabled={busy}
        >
          {busy ? "가입하는 중…" : "가입하기"}
        </button>
      </form>
      <p className="auth-switch">
        이미 계정이 있나요?{" "}
        <Link to="/login" state={location.state}>
          로그인
        </Link>
      </p>
    </AuthShell>
  );
}
