import React from 'react';
import { Pencil, Trash2, Heart } from 'lucide-react';
import { Card } from '@/components/ui/card';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { cn } from '@/lib/utils';
import Favicon from '@/components/Favicon';
import { FavoriteService } from '@/services/favoriteService';
import type { BookmarkItem } from '@/types/chrome-bookmarks';

interface BookmarkCardProps {
  bookmark: BookmarkItem;
  onEdit: (bookmark: BookmarkItem) => void;
  onDelete: (bookmark: BookmarkItem) => void;
  onToggleFavorite: (bookmark: BookmarkItem) => void;
  onClick: (bookmark: BookmarkItem) => void;
  isDragging?: boolean;
  onDragStart?: (bookmark: BookmarkItem) => void;
  onDragEnd?: () => void;
  draggable?: boolean;
}

// 使用 React.memo 优化性能，只有 props 改变时才重新渲染
const BookmarkCard = React.memo<BookmarkCardProps>(({
  bookmark,
  onEdit,
  onDelete,
  onToggleFavorite,
  onClick,
  isDragging = false,
  onDragStart,
  onDragEnd,
  draggable = true
}) => {
  const isFavorite = FavoriteService.isFavorite(bookmark.id);
  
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
    favicon.src = `https://www.google.com/s2/favicons?domain=${new URL(bookmark.url).hostname}&sz=16`;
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
        <Card
          className={cn(
            "group relative h-30 p-4 cursor-pointer border-border/70 shadow-none",
            "transition-[border-color,box-shadow,opacity] duration-200",
            isDragging
              ? "opacity-50"
              : "hover:border-foreground/25 hover:shadow-[0_10px_30px_-12px_rgb(0_0_0/0.18)]"
          )}
          onClick={() => onClick(bookmark)}
          draggable={draggable}
          onDragStart={draggable ? handleDragStart : undefined}
          onDragEnd={draggable ? handleDragEnd : undefined}
        >
          <div className="h-full flex flex-col items-center justify-center text-center gap-2">
            <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-xl bg-muted/70 transition-colors group-hover:bg-muted">
              <Favicon
                url={bookmark.url}
                className="h-5 w-5"
                fallbackClassName="h-5 w-5 text-muted-foreground"
              />
            </div>
            <div className="min-h-0">
              <h3 className="font-medium text-sm line-clamp-1 leading-tight transition-colors group-hover:text-primary">
                {bookmark.title}
              </h3>
              <p className="mt-1 font-mono text-[10px] uppercase tracking-wider text-muted-foreground/70 line-clamp-1">
                {new URL(bookmark.url).hostname}
              </p>
            </div>
          </div>
        </Card>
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
  // 自定义比较函数，只有这些属性改变时才重新渲染
  return (
    prevProps.bookmark.id === nextProps.bookmark.id &&
    prevProps.bookmark.title === nextProps.bookmark.title &&
    prevProps.bookmark.url === nextProps.bookmark.url &&
    prevProps.isDragging === nextProps.isDragging &&
    prevProps.draggable === nextProps.draggable &&
    // 检查是否收藏状态改变
    FavoriteService.isFavorite(prevProps.bookmark.id) === FavoriteService.isFavorite(nextProps.bookmark.id)
  );
});

BookmarkCard.displayName = 'BookmarkCard';

export default BookmarkCard;
