import BookmarkCard from '@/components/BookmarkCard';
import { cn } from '@/lib/utils';
import type { BookmarkItem } from '@/types/chrome-bookmarks';

export const BOOKMARK_GRID_CLASS =
  'grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-4 gap-y-8';

interface BookmarkGridProps {
  bookmarks: BookmarkItem[];
  isFavorite: (id: string) => boolean;
  onEdit: (bookmark: BookmarkItem) => void;
  onDelete: (bookmark: BookmarkItem) => void;
  onToggleFavorite: (bookmark: BookmarkItem) => void;
  onClick: (bookmark: BookmarkItem) => void;
  selectedIndex?: number;
  showFolderPath?: boolean;
  draggable?: boolean;
  className?: string;
}

const BookmarkGrid = ({
  bookmarks,
  isFavorite,
  onEdit,
  onDelete,
  onToggleFavorite,
  onClick,
  selectedIndex = -1,
  showFolderPath = false,
  draggable = true,
  className,
}: BookmarkGridProps) => {
  return (
    <div className={cn(BOOKMARK_GRID_CLASS, className)}>
      {bookmarks.map((bookmark, idx) => (
        <BookmarkCard
          key={bookmark.id}
          bookmark={bookmark}
          isFavorite={isFavorite(bookmark.id)}
          onEdit={onEdit}
          onDelete={onDelete}
          onToggleFavorite={onToggleFavorite}
          onClick={onClick}
          draggable={draggable}
          highlighted={idx === selectedIndex}
          showFolderPath={showFolderPath}
        />
      ))}
    </div>
  );
};

export default BookmarkGrid;
