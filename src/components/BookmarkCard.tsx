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
}

// 使用 React.memo 优化性能，只有 props 改变时才重新渲染
const BookmarkCard = React.memo<BookmarkCardProps>(({
  bookmark,
  onEdit,
  onDelete,
  onToggleFavorite,
  onClick
}) => {
  const isFavorite = FavoriteService.isFavorite(bookmark.id);
  
  return (
    <ContextMenu>
      <ContextMenuTrigger>
        <Card
          className="group relative h-32 p-4 hover:shadow-lg transition-transform duration-200 hover:scale-105 cursor-pointer hover:z-10"
          onClick={() => onClick(bookmark)}
        >
          <div className="h-full flex flex-col items-center justify-center text-center">
            <div className="flex-shrink-0">
              <Favicon 
                url={bookmark.url} 
                className="h-8 w-8 mx-auto" 
                fallbackClassName="h-8 w-8 text-muted-foreground mx-auto" 
              />
            </div>
            <div className="flex-1 min-h-0 mt-2 flex flex-col justify-center">
              <h3 className="font-medium text-sm line-clamp-2 leading-tight mb-1 transition-colors group-hover:text-primary">
                {bookmark.title}
              </h3>
              <p className="text-xs text-muted-foreground line-clamp-1">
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
    // 检查是否收藏状态改变
    FavoriteService.isFavorite(prevProps.bookmark.id) === FavoriteService.isFavorite(nextProps.bookmark.id)
  );
});

BookmarkCard.displayName = 'BookmarkCard';

export default BookmarkCard;
