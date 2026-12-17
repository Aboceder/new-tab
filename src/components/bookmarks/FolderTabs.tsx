import { useEffect, useRef, type DragEvent } from 'react';
import { Heart } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { BookmarkFolder } from '@/types/chrome-bookmarks';

const FAVORITES_TARGET = 'favorites';

interface FolderTabsProps {
  folders: BookmarkFolder[];
  selectedFolder: string | null;
  dragOverFolder: string | null;
  onSelectFolder: (folderId: string | null) => void;
  onDragOverFolderChange: (target: string | null) => void;
  onDropOnFolder: (bookmarkId: string, folderId: string | null) => void;
}

const FolderTabs = ({
  folders,
  selectedFolder,
  dragOverFolder,
  onSelectFolder,
  onDragOverFolderChange,
  onDropOnFolder,
}: FolderTabsProps) => {
  const tagContainerRef = useRef<HTMLDivElement>(null);

  // 处理标签栏横向滚动
  useEffect(() => {
    const container = tagContainerRef.current;
    if (!container) return;

    const handleWheel = (e: WheelEvent) => {
      if (e.deltaY !== 0) {
        e.preventDefault();
        container.scrollLeft += e.deltaY;
      }
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  const handleDragOver = (e: DragEvent, target: string) => {
    e.preventDefault();
    onDragOverFolderChange(target);
  };

  const handleDrop = (e: DragEvent, folderId: string | null) => {
    e.preventDefault();
    const bookmarkId = e.dataTransfer.getData('bookmarkId');
    if (bookmarkId) {
      onDropOnFolder(bookmarkId, folderId);
    }
    onDragOverFolderChange(null);
  };

  return (
    <div className="pb-2">
      <div
        ref={tagContainerRef}
        className="overflow-x-auto overflow-y-hidden scrollbar-hide">
        <div className="flex justify-center">
          {/* 喜欢标签 */}
          <button
            className={cn(
              "group relative flex-shrink-0 px-3 py-2 transition-colors",
              !selectedFolder ? "text-primary" : "text-muted-foreground hover:text-foreground",
              dragOverFolder === FAVORITES_TARGET && "text-primary"
            )}
            onClick={() => onSelectFolder(null)}
            onDragOver={(e) => handleDragOver(e, FAVORITES_TARGET)}
            onDragLeave={() => onDragOverFolderChange(null)}
            onDrop={(e) => handleDrop(e, null)}
          >
            <Heart className={cn("h-4 w-4", !selectedFolder && "fill-current")} />
            <span className={cn(
              "absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary transition-opacity",
              !selectedFolder ? "opacity-100" : "opacity-0 group-hover:opacity-30"
            )} />
          </button>

          {/* 文件夹标签 */}
          {folders.map((folder) => (
            <button
              key={folder.id}
              className={cn(
                "group relative flex-shrink-0 px-3 py-2 text-sm transition-colors",
                selectedFolder === folder.id ? "text-foreground font-medium" : "text-muted-foreground hover:text-foreground",
                dragOverFolder === folder.id && "text-primary"
              )}
              onClick={() => onSelectFolder(folder.id)}
              onDragOver={(e) => handleDragOver(e, folder.id)}
              onDragLeave={() => onDragOverFolderChange(null)}
              onDrop={(e) => handleDrop(e, folder.id)}
            >
              {folder.title}
              <span className={cn(
                "absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary transition-opacity",
                selectedFolder === folder.id ? "opacity-100" : "opacity-0 group-hover:opacity-30"
              )} />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default FolderTabs;
