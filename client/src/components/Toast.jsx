import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useBookmarks } from '../context/BookmarkContext';
import { CloseIcon } from './Icons';

// 북마크 관련 안내(로그인 필요·오류). 5초 뒤 자동으로 닫힌다.
export default function Toast() {
  const { toast, closeToast } = useBookmarks();
  const location = useLocation();

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(closeToast, 5000);
    return () => clearTimeout(t);
  }, [toast, closeToast]);

  // 화면을 옮기면 닫기
  useEffect(() => {
    closeToast();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname]);

  if (!toast) return null;
  return (
    <div className="toast" role="status" aria-live="polite">
      <p>{toast.message}</p>
      {toast.type === 'login' && (
        <Link to="/login" state={{ from: location.pathname + location.search }} className="toast-action" onClick={closeToast}>
          로그인
        </Link>
      )}
      <button type="button" className="toast-close" onClick={closeToast} aria-label="닫기">
        <CloseIcon width={18} height={18} />
      </button>
    </div>
  );
}
