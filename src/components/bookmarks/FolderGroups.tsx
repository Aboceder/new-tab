import { ChevronRight, Folder } from 'lucide-react';
import BookmarkGrid from './BookmarkGrid';
import type { BookmarkGroup, BookmarkItem } from '@/types/chrome-bookmarks';

interface FolderGroupsProps {
  groups: BookmarkGroup[];
  isFavorite: (id: string) => boolean;
  onEdit: (bookmark: BookmarkItem) => void;
  onDelete: (bookmark: BookmarkItem) => void;
  onToggleFavorite: (bookmark: BookmarkItem) => void;
  onClick: (bookmark: BookmarkItem) => void;
}

const FolderGroups = ({
  groups,
  isFavorite,
  onEdit,
  onDelete,
  onToggleFavorite,
  onClick,
}: FolderGroupsProps) => {
  return (
    <div className="space-y-8">
      {groups.map((group, groupIndex) => (
        <div key={`${group.folder.id}-${groupIndex}`} className="animate-in fade-in duration-700">
          {/* 分组标题 - 只有包含子文件夹的才显示路径导航 */}
          {group.folder.path.length > 1 && (
            <div className="flex items-center gap-2 mb-4">
              <Folder className="h-4 w-4 text-muted-foreground" />
              <div className="flex items-center gap-1 text-sm font-medium">
                {group.folder.path.map((segment, index) => (
                  <span key={index} className="flex items-center gap-1">
                    {index > 0 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                    <span className={index === group.folder.path.length - 1 ? "text-foreground" : "text-muted-foreground"}>
                      {segment}
                    </span>
                  </span>
                ))}
              </div>
            </div>
          )}

          {/* 该分组的书签 */}
          <BookmarkGrid
            bookmarks={group.bookmarks}
            isFavorite={isFavorite}
            onEdit={onEdit}
            onDelete={onDelete}
            onToggleFavorite={onToggleFavorite}
            onClick={onClick}
          />
        </div>
      ))}
    </div>
  );
};

export default FolderGroups;
