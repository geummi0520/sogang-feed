import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import * as api from '../services/api';
import { useAuth } from './AuthContext';
import { clearNoticeCache } from '../hooks/useNoticeList';
import { dropReminder } from '../hooks/useReminders';

// 북마크 상태를 화면 사이에서 공유한다.
// 서버가 준 notice.bookmarked 위에, 이 세션에서 누른 결과(overrides)를 덮어써서
// 목록·상세·마이페이지가 새로고침 없이 같은 상태를 보여준다.
const BookmarkContext = createContext(null);

export function BookmarkProvider({ children }) {
  const { status, me, refresh } = useAuth();
  const [overrides, setOverrides] = useState(() => new Map());
  const [bookmarkVersion, setBookmarkVersion] = useState(0);
  const [toast, setToast] = useState(null); // { type: 'login' | 'error', message }
  const pending = useRef(new Set());

  // 다른 계정으로 바뀌면(로그인·로그아웃) 덮어쓴 상태와 기억한 목록을 비운다
  const account = status === 'user' ? me?.username : status;
  useEffect(() => {
    setOverrides(new Map());
    clearNoticeCache();
  }, [account]);

  const isBookmarked = useCallback((notice) => overrides.get(notice.id) ?? Boolean(notice.bookmarked), [overrides]);

  const setOne = (id, value) =>
    setOverrides((m) => {
      const next = new Map(m);
      next.set(id, value);
      return next;
    });

  const toggle = useCallback(
    async (notice) => {
      if (status === 'loading') return;
      if (status !== 'user') {
        setToast({ type: 'login', message: '북마크는 로그인 후 사용할 수 있어요.' });
        return;
      }
      const id = notice.id;
      if (pending.current.has(id)) return; // 연타 방지
      const current = overrides.get(id) ?? Boolean(notice.bookmarked);
      pending.current.add(id);
      setOne(id, !current); // 먼저 화면에 반영하고, 실패하면 되돌린다
      try {
        if (current) {
          await api.removeBookmark(id);
          dropReminder(id); // 북마크를 해제하면 리마인더에서도 빠진다
        }
        else await api.addBookmark(id);
        // 서버 저장이 성공한 뒤에만 추천 결과를 다시 조회하도록 버전을 변경한다.
        setBookmarkVersion((v) => v + 1);
      } catch (e) {
        setOne(id, current);
        if (e.status === 401) {
          refresh();
          setToast({ type: 'login', message: '로그인이 만료됐어요. 다시 로그인해 주세요.' });
        } else {
          setToast({ type: 'error', message: e.message });
        }
      } finally {
        pending.current.delete(id);
      }
    },
    [status, overrides, refresh]
  );

  // 다른 화면에서도 같은 안내 토스트를 쓴다(예: 비로그인으로 내 피드 탭을 누를 때)
  const notify = useCallback((type, message) => setToast({ type, message }), []);
  const closeToast = useCallback(() => setToast(null), []);
  const value = useMemo(
    () => ({ isBookmarked, toggle, bookmarkVersion, toast, notify, closeToast }),
    [isBookmarked, toggle, bookmarkVersion, toast, notify, closeToast]
  );
  return <BookmarkContext.Provider value={value}>{children}</BookmarkContext.Provider>;
}

export function useBookmarks() {
  const ctx = useContext(BookmarkContext);
  if (!ctx) throw new Error('useBookmarks는 BookmarkProvider 안에서 사용해야 합니다.');
  return ctx;
}
