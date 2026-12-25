import { useCallback, useEffect, useState } from 'react';
import { fetchReminders, dismissReminder } from '../services/api';

// F-08 리마인더 조회. 마지막 결과를 기억해 두었다가 홈에 다시 들어오면 바로 보여주고 뒤에서 새로 받는다.
// 상세를 열었거나 북마크를 해제한 공지는 기억해 둔 목록에서 바로 빼서, 돌아왔을 때 잠깐 보였다 사라지지 않게 한다.
let cache = { username: null, items: null };
export function dropReminder(noticeId) {
  if (cache.items) cache.items = cache.items.filter((n) => n.id !== noticeId);
}

export function useReminders({ username, enabled, onError }) {
  const [items, setItems] = useState(() => (cache.username === username ? cache.items : null));

  useEffect(() => {
    if (!enabled) return;
    const ctrl = new AbortController();
    fetchReminders({ signal: ctrl.signal })
      .then((r) => {
        cache = { username, items: r.items };
        setItems(r.items);
      })
      .catch(() => {}); // 리마인더는 보조 영역: 실패하면 조용히 숨긴다
    return () => ctrl.abort();
  }, [enabled, username]);

  // "확인했어요": 먼저 화면에서 빼고, 실패하면 되돌린다. 성공하면 다시 받아 대기 중인 북마크로 3개를 채운다.
  const dismiss = useCallback(
    async (notice) => {
      const before = items;
      const next = (items ?? []).filter((n) => n.id !== notice.id);
      setItems(next);
      cache = { username, items: next };
      try {
        await dismissReminder(notice.id);
      } catch (e) {
        setItems(before);
        cache = { username, items: before };
        onError?.(e);
        return;
      }
      fetchReminders()
        .then((r) => {
          cache = { username, items: r.items };
          setItems(r.items);
        })
        .catch(() => {}); // 다시 받기 실패는 무시(이미 뺀 상태 유지)
    },
    [items, username, onError]
  );

  return { items: items ?? [], dismiss };
}
