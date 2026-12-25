import { useBookmarks } from '../context/BookmarkContext';
import { StarIcon } from './Icons';

// variant="icon": 카드의 별 / variant="full": 상세의 "북마크" 버튼
export default function BookmarkButton({ notice, variant = 'icon', className = '' }) {
  const { isBookmarked, toggle } = useBookmarks();
  const on = isBookmarked(notice);
  const label = on ? '북마크 해제' : '북마크';
  const onClick = (e) => {
    e.preventDefault(); // 카드 링크로 이동하지 않게
    e.stopPropagation();
    toggle(notice);
  };

  if (variant === 'full') {
    return (
      <button type="button" className={`btn btn-soft bookmark-full${on ? ' is-on' : ''} ${className}`} onClick={onClick} aria-pressed={on}>
        <StarIcon filled={on} width={18} height={18} />
        {on ? '북마크됨' : '북마크'}
      </button>
    );
  }
  return (
    <button type="button" className={`star-btn${on ? ' is-on' : ''} ${className}`} onClick={onClick} aria-pressed={on} aria-label={label} title={label}>
      <StarIcon filled={on} />
    </button>
  );
}
