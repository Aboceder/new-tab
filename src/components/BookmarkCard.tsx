import React from 'react';
import { Pencil, Trash2, Heart } from 'lucide-react';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { cn } from '@/lib/utils';
import Favicon from '@/components/Favicon';
import FaviconService from '@/services/faviconService';
import type { BookmarkItem } from '@/types/chrome-bookmarks';

interface BookmarkCardProps {
  bookmark: BookmarkItem;
  isFavorite: boolean;
  onEdit: (bookmark: BookmarkItem) => void;
  onDelete: (bookmark: BookmarkItem) => void;
  onToggleFavorite: (bookmark: BookmarkItem) => void;
  onClick: (bookmark: BookmarkItem) => void;
  isDragging?: boolean;
  onDragStart?: (bookmark: BookmarkItem) => void;
  onDragEnd?: () => void;
  draggable?: boolean;
  /** 键盘导航高亮 */
  highlighted?: boolean;
  /** 是否显示所在文件夹路径（搜索结果用） */
  showFolderPath?: boolean;
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}

// 使用 React.memo 优化性能，只有 props 改变时才重新渲染
const BookmarkCard = React.memo<BookmarkCardProps>(({
  bookmark,
  isFavorite,
  onEdit,
  onDelete,
  onToggleFavorite,
  onClick,
  isDragging = false,
  onDragStart,
  onDragEnd,
  draggable = true,
  highlighted = false,
  showFolderPath = false
}) => {
  const handleDragStart = (e: React.DragEvent) => {
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('bookmarkId', bookmark.id);
    e.dataTransfer.setData('bookmarkData', JSON.stringify(bookmark));

    // 创建自定义拖动图像
    const dragImage = document.createElement('div');
    dragImage.style.cssText = `
      position: absolute;
      top: -1000px;
      left: -1000px;
      background: rgba(255, 255, 255, 0.95);
      border: 1px solid rgba(0, 0, 0, 0.1);
      border-radius: 8px;
      padding: 8px 12px;
      box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
      display: flex;
      align-items: center;
      gap: 8px;
      max-width: 200px;
      z-index: 1000;
    `;

    // 创建favicon图标
    const favicon = document.createElement('img');
    favicon.src = FaviconService.getFaviconUrlSync(bookmark.url, 16);
    favicon.style.cssText = 'width: 16px; height: 16px; flex-shrink: 0;';
    favicon.onerror = () => {
      favicon.style.display = 'none';
    };

    // 创建标题文本
    const title = document.createElement('span');
    title.textContent = bookmark.title;
    title.style.cssText = `
      font-size: 12px;
      color: #333;
      white-space: nowrap;
      overflow: hidden;
      text-overflow: ellipsis;
    `;

    dragImage.appendChild(favicon);
    dragImage.appendChild(title);
    document.body.appendChild(dragImage);

    // 设置拖动图像
    e.dataTransfer.setDragImage(dragImage, 0, 0);

    // 清理临时元素
    setTimeout(() => {
      document.body.removeChild(dragImage);
    }, 0);

    onDragStart?.(bookmark);
  };

  const handleDragEnd = () => {
    onDragEnd?.();
  };

  return (
    <ContextMenu>
      <ContextMenuTrigger>
        <div
          data-selected={highlighted || undefined}
          className={cn(
            "group relative flex h-full cursor-pointer flex-col items-center select-none",
            "transition-opacity duration-200",
            isDragging && "opacity-50"
          )}
          onClick={() => onClick(bookmark)}
          draggable={draggable}
          onDragStart={draggable ? handleDragStart : undefined}
          onDragEnd={draggable ? handleDragEnd : undefined}
          title={`${bookmark.title}\n${getHostname(bookmark.url)}`}
        >
          <div
            className={cn(
              "flex h-16 w-16 items-center justify-center rounded-2xl border border-border/60 bg-card shadow-sm",
              "transition-all duration-200",
              "group-hover:-translate-y-1 group-hover:border-primary/30 group-hover:shadow-lg group-hover:shadow-primary/20",
              highlighted && "-translate-y-1 border-primary/50 shadow-lg shadow-primary/20 ring-2 ring-primary/40"
            )}
          >
            <Favicon
              url={bookmark.url}
              className="h-7 w-7"
              fallbackClassName="h-7 w-7 text-muted-foreground"
            />
          </div>
          <h3 className="mt-2.5 w-full px-1 text-center text-[13px] leading-snug truncate text-foreground/75 transition-colors group-hover:text-foreground">
            {bookmark.title}
          </h3>
          {showFolderPath && bookmark.path && bookmark.path.length > 0 && (
            <p className="mt-0.5 w-full px-1 text-center text-[11px] truncate text-muted-foreground/70">
              {bookmark.path.join(' / ')}
            </p>
          )}
        </div>
      </ContextMenuTrigger>
      <ContextMenuContent>
        <ContextMenuItem
          onClick={() => onToggleFavorite(bookmark)}
          className="gap-2"
        >
          <Heart
            className={cn(
              "h-4 w-4",
              isFavorite && "fill-current text-red-500"
            )}
          />
          {isFavorite ? '取消喜欢' : '喜欢'}
        </ContextMenuItem>
        <ContextMenuItem
          onClick={() => onEdit(bookmark)}
          className="gap-2"
        >
          <Pencil className="h-4 w-4" />
          编辑
        </ContextMenuItem>
        <ContextMenuItem
          onClick={() => onDelete(bookmark)}
          className="gap-2 text-destructive focus:text-destructive"
        >
          <Trash2 className="h-4 w-4" />
          删除
        </ContextMenuItem>
      </ContextMenuContent>
    </ContextMenu>
  );
}, (prevProps, nextProps) => {
  return (
    prevProps.bookmark.id === nextProps.bookmark.id &&
    prevProps.bookmark.title === nextProps.bookmark.title &&
    prevProps.bookmark.url === nextProps.bookmark.url &&
    prevProps.bookmark.path?.join('/') === nextProps.bookmark.path?.join('/') &&
    prevProps.isFavorite === nextProps.isFavorite &&
    prevProps.isDragging === nextProps.isDragging &&
    prevProps.draggable === nextProps.draggable &&
    prevProps.highlighted === nextProps.highlighted &&
    prevProps.showFolderPath === nextProps.showFolderPath &&
    prevProps.onEdit === nextProps.onEdit &&
    prevProps.onDelete === nextProps.onDelete &&
    prevProps.onToggleFavorite === nextProps.onToggleFavorite &&
    prevProps.onClick === nextProps.onClick &&
    prevProps.onDragStart === nextProps.onDragStart &&
    prevProps.onDragEnd === nextProps.onDragEnd
  );
});

BookmarkCard.displayName = 'BookmarkCard';

export default BookmarkCard;
