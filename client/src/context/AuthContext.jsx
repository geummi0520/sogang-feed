import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import * as api from '../services/api';
import { clearNoticeCache } from '../hooks/useNoticeList';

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

  const login = useCallback(async (username, password, remember = false) => {
    await api.login(username, password, remember);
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

  // 구독 변경(F-04): 저장 후 내 정보와 기억해 둔 목록(내 피드)을 갱신
  const saveSubscriptions = useCallback(async (sources) => {
    const r = await api.putSubscriptions(sources);
    clearNoticeCache();
    setState((s) => (s.me ? { ...s, me: { ...s.me, subscriptions: r.subscriptions } } : s));
    return r.subscriptions;
  }, []);

  // 관심 키워드 변경(F-09)
  const saveKeywords = useCallback(async (keywords) => {
    const r = await api.putKeywords(keywords);
    setState((s) => (s.me ? { ...s, me: { ...s.me, keywords: r.keywords } } : s));
    return r.keywords;
  }, []);

  const value = useMemo(
    () => ({ ...state, refresh, login, signup, logout, saveSubscriptions, saveKeywords }),
    [state, refresh, login, signup, logout, saveSubscriptions, saveKeywords]
  );
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth는 AuthProvider 안에서 사용해야 합니다.');
  return ctx;
}
