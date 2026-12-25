import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as api from '../services/api';

// 로그인 상태: loading(확인 중) / guest / user. 새로고침하면 /api/me로 세션을 다시 확인한다.
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [state, setState] = useState({ status: 'loading', me: null });

  const refresh = useCallback(async () => {
    try {
      const me = await api.fetchMe();
      setState({ status: 'user', me });
      return me;
    } catch (e) {
      // 401 = 로그인 안 됨. 그 밖의 오류(서버 연결 실패)도 비로그인으로 보여준다.
      setState({ status: 'guest', me: null });
      if (e.status !== 401) console.warn('로그인 상태 확인 실패:', e.message);
      return null;
    }
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const login = useCallback(async (username, password) => {
    await api.login(username, password);
    return refresh();
  }, [refresh]);

  const signup = useCallback(async (username, password) => {
    await api.signup(username, password);
    return refresh();
  }, [refresh]);

  const logout = useCallback(async () => {
    try {
      await api.logout();
    } finally {
      setState({ status: 'guest', me: null });
    }
  }, []);

  const value = useMemo(() => ({ ...state, refresh, login, signup, logout }), [state, refresh, login, signup, logout]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth는 AuthProvider 안에서 사용해야 합니다.');
  return ctx;
}
