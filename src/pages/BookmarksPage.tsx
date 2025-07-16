import React, { useState, useEffect, useCallback } from 'react';
import { Search, Bookmark, Pencil, Trash2, Heart } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import {
  ContextMenu,
  ContextMenuContent,
  ContextMenuItem,
  ContextMenuTrigger,
} from '@/components/ui/context-menu';
import { BookmarkService } from '@/services/bookmarkService';
import type { BookmarkFolder, BookmarkItem } from '@/types/chrome-bookmarks';
import { cn } from '@/lib/utils';
import Favicon from '@/components/Favicon';
import FaviconService from '@/services/faviconService';
import { FavoriteService } from '@/services/favoriteService';
import { toast } from 'sonner';
import EditBookmarkDialog from '@/components/EditBookmarkDialog';

// 声明全局chrome变量
declare const chrome: any;

const BookmarksPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [folders, setFolders] = useState<BookmarkFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [searchResults, setSearchResults] = useState<BookmarkItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<BookmarkItem | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const tagContainerRef = React.useRef<HTMLDivElement>(null);

  // 加载文件夹
  useEffect(() => {
    const loadFolders = async () => {
      try {
        const allFolders = await BookmarkService.getAllFolders();
        setFolders(allFolders);
        // 默认选择收藏（红心），selectedFolder 为 null 表示选中收藏
        setSelectedFolder(null);
      } catch (error) {
        console.error('Failed to load folders:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadFolders();
  }, []);


  // 加载选中文件夹的书签或收藏的书签
  useEffect(() => {
    if (!selectedFolder && !searchQuery) {
      // 显示收藏的书签
      loadFavoriteBookmarks();
    } else if (selectedFolder && !searchQuery) {
      loadBookmarksByFolder(selectedFolder);
    }
  }, [selectedFolder, searchQuery]);

  const loadBookmarksByFolder = async (folderId: string) => {
    setIsLoading(true);
    try {
      const folderBookmarks = await BookmarkService.getBookmarksByFolder(folderId);
      setBookmarks(folderBookmarks);
    } catch (error) {
      console.error('Failed to load bookmarks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 加载收藏的书签
  const loadFavoriteBookmarks = async () => {
    setIsLoading(true);
    try {
      const favoriteIds = FavoriteService.getFavorites();
      if (favoriteIds.size === 0) {
        setBookmarks([]);
      } else {
        const allBookmarks = await BookmarkService.getAllBookmarkItems();
        const favoriteBookmarks = allBookmarks.filter(bookmark => 
          favoriteIds.has(bookmark.id)
        );
        setBookmarks(favoriteBookmarks);
      }
    } catch (error) {
      console.error('Failed to load favorite bookmarks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 搜索处理
  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);
    
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      const results = await BookmarkService.searchBookmarks(query);
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // Google搜索
  const handleGoogleSearch = () => {
    if (searchQuery.trim()) {
      window.open(`https://www.google.com/search?q=${encodeURIComponent(searchQuery)}`, '_blank');
    }
  };

  const displayBookmarks = searchQuery ? searchResults : bookmarks;

  // 处理标签栏横向滚动
  React.useEffect(() => {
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

  // 编辑书签
  const handleEditBookmark = (bookmark: BookmarkItem) => {
    setEditingBookmark(bookmark);
    setIsEditDialogOpen(true);
  };

  // 保存编辑的书签
  const handleSaveBookmark = async (updatedBookmark: BookmarkItem) => {
    if (typeof chrome !== 'undefined' && chrome.bookmarks) {
      try {
        await chrome.bookmarks.update(updatedBookmark.id, {
          title: updatedBookmark.title,
          url: updatedBookmark.url
        });
        
        // 更新本地状态
        if (searchQuery) {
          setSearchResults(results => 
            results.map(b => b.id === updatedBookmark.id ? updatedBookmark : b)
          );
        } else {
          setBookmarks(bookmarks => 
            bookmarks.map(b => b.id === updatedBookmark.id ? updatedBookmark : b)
          );
        }
        
        toast.success('书签已更新', {
          duration: 1500,
          style: {
            background: 'hsl(var(--background))',
            color: '#22c55e',
            border: '1px solid hsl(var(--border))',
          },
        });
      } catch (error) {
        console.error('Failed to update bookmark:', error);
        toast.error('更新书签失败', {
          duration: 1500,
          style: {
            background: 'hsl(var(--background))',
            color: '#ef4444',
            border: '1px solid hsl(var(--border))',
          },
        });
      }
    }
  };

  // 删除书签
  const handleDeleteBookmark = async (bookmark: BookmarkItem) => {
    if (typeof chrome !== 'undefined' && chrome.bookmarks) {
      try {
        await chrome.bookmarks.remove(bookmark.id);
        // 删除对应的favicon缓存
        FaviconService.removeCacheForUrl(bookmark.url);
        
        // 检查当前文件夹是否还有书签
        if (selectedFolder) {
          const folderBookmarks = await BookmarkService.getBookmarksByFolder(selectedFolder);
          
          // 如果文件夹已经空了，删除该文件夹
          if (folderBookmarks.length === 0) {
            try {
              await chrome.bookmarks.remove(selectedFolder);
              // 重新加载文件夹列表
              const allFolders = await BookmarkService.getAllFolders();
              setFolders(allFolders);
              
              // 选择第一个有书签的文件夹
              const firstFolderWithBookmarks = allFolders.find(f => f.count > 0);
              if (firstFolderWithBookmarks) {
                setSelectedFolder(firstFolderWithBookmarks.id);
              } else {
                setSelectedFolder(null);
                setBookmarks([]);
              }
              
              toast.success('空文件夹已自动删除', {
                duration: 1500,
                style: {
                  background: 'hsl(var(--background))',
                  color: '#22c55e',
                  border: '1px solid hsl(var(--border))',
                },
              });
            } catch (folderError) {
              console.error('Failed to delete empty folder:', folderError);
            }
          } else {
            // 如果文件夹还有书签，只刷新当前文件夹
            setBookmarks(folderBookmarks);
          }
        }
        
        toast.success('书签已删除', {
          duration: 1500,
          style: {
            background: 'hsl(var(--background))',
            color: '#22c55e',
            border: '1px solid hsl(var(--border))',
          },
        });
      } catch (error) {
        console.error('Failed to delete bookmark:', error);
        toast.error('删除书签失败', {
          duration: 1500,
          style: {
            background: 'hsl(var(--background))',
            color: '#ef4444',
            border: '1px solid hsl(var(--border))',
          },
        });
      }
    }
  };

  return (
    <div className="h-screen flex flex-col">
      {/* 固定的顶部区域 */}
      <div className="flex-shrink-0 bg-background sticky top-0 z-20">
        <div className="container mx-auto px-6 pt-6 max-w-7xl">
          {/* 搜索栏 */}
          <div className="mb-6">
            <div className="relative max-w-2xl mx-auto">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                type="text"
                placeholder="搜索书签或输入关键词..."
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-12 pr-12 h-12 text-base rounded-full border focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 transition-all"
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    handleGoogleSearch();
                  }
                }}
              />
              <Button
                size="icon"
                variant="ghost"
                onClick={handleGoogleSearch}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full hover:bg-transparent"
              >
                <img src="/google.svg" alt="Google" className="h-5 w-5" />
              </Button>
            </div>
          </div>

          {/* 文件夹标签 */}
          {!searchQuery && (
            <div className="pb-4">
              <div 
                ref={tagContainerRef}
                className="overflow-x-auto overflow-y-hidden scrollbar-hide">
                <div className="flex gap-2">
                  {/* 喜欢标签 */}
                  <div
                    className={cn(
                      "cursor-pointer flex-shrink-0 py-1.5 px-3 rounded-md border transition-all",
                      !selectedFolder ? "bg-primary text-primary-foreground shadow-md" : "hover:bg-accent"
                    )}
                    onClick={() => setSelectedFolder(null)}
                  >
                    <Heart className="h-4 w-4" />
                  </div>
                  
                  {/* 文件夹标签 */}
                  {folders.map((folder) => (
                      <Badge
                        key={folder.id}
                        variant={selectedFolder === folder.id ? 'default' : 'outline'}
                        className={cn(
                          "cursor-pointer flex-shrink-0 py-1.5 px-3",
                          selectedFolder === folder.id && "shadow-md"
                        )}
                        onClick={() => setSelectedFolder(folder.id)}
                      >
                        {folder.title}
                      </Badge>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 可滚动的内容区域 */}
      <div className="flex-1 overflow-y-auto relative scrollbar-hide">
        {/* 顶部渐变遮罩 */}
        <div className="sticky top-0 h-6 bg-gradient-to-b from-background to-transparent pointer-events-none z-10" />
        
        <div className="container mx-auto px-6 pb-6 max-w-7xl">
          {/* 书签网格 */}
          {isLoading ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {Array.from({ length: 10 }).map((_, i) => (
            <Card key={i} className="h-32 p-4">
              <Skeleton className="h-8 w-8 rounded mb-3 mx-auto" />
              <Skeleton className="h-4 w-full mb-2" />
              <Skeleton className="h-3 w-2/3 mx-auto" />
            </Card>
          ))}
        </div>
      ) : displayBookmarks.length > 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-5">
          {displayBookmarks.map((bookmark) => (
            <ContextMenu key={bookmark.id}>
              <ContextMenuTrigger>
                <Card
                  className="group relative h-32 p-4 hover:shadow-lg transition-all hover:scale-105 cursor-pointer hover:z-10"
                  onClick={() => {
                    if (typeof chrome !== 'undefined' && chrome.tabs) {
                      chrome.tabs.create({ url: bookmark.url });
                    } else {
                      window.open(bookmark.url, '_blank');
                    }
                  }}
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
                      <h3 className="font-medium text-sm line-clamp-2 leading-tight mb-1">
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
                  onClick={async () => {
                    const isFavorited = FavoriteService.toggleFavorite(bookmark.id);
                    toast.success(isFavorited ? '已添加到收藏' : '已取消收藏', {
                      duration: 1500,
                      style: {
                        background: 'hsl(var(--background))',
                        color: '#22c55e',
                        border: '1px solid hsl(var(--border))',
                      },
                    });
                    
                    // 如果在收藏视图中，需要刷新列表
                    if (!selectedFolder) {
                      await loadFavoriteBookmarks();
                    }
                  }}
                  className="gap-2"
                >
                  <Heart 
                    className={cn(
                      "h-4 w-4",
                      FavoriteService.isFavorite(bookmark.id) && "fill-current text-red-500"
                    )} 
                  />
                  {FavoriteService.isFavorite(bookmark.id) ? '取消喜欢' : '喜欢'}
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => handleEditBookmark(bookmark)}
                  className="gap-2"
                >
                  <Pencil className="h-4 w-4" />
                  编辑
                </ContextMenuItem>
                <ContextMenuItem
                  onClick={() => handleDeleteBookmark(bookmark)}
                  className="gap-2 text-destructive focus:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                  删除
                </ContextMenuItem>
              </ContextMenuContent>
            </ContextMenu>
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
          <Bookmark className="h-12 w-12 mb-4 opacity-50" />
          <p className="text-lg font-medium">
            {searchQuery ? '没有找到匹配的书签' : (!selectedFolder ? '暂无收藏的书签' : '该文件夹暂无书签')}
          </p>
          <p className="text-sm mt-2">
            {searchQuery ? '试试其他关键词' : (!selectedFolder ? '右键点击书签选择"喜欢"来添加收藏' : '选择其他文件夹查看')}
          </p>
        </div>
      )}

          {/* 搜索结果统计 */}
          {searchQuery && !isSearching && (
            <div className="mt-6 text-center text-sm text-muted-foreground">
              找到 {searchResults.length} 个相关书签
            </div>
          )}
        </div>
      </div>
      
      {/* 编辑书签对话框 */}
      <EditBookmarkDialog
        bookmark={editingBookmark}
        open={isEditDialogOpen}
        onOpenChange={setIsEditDialogOpen}
        onSave={handleSaveBookmark}
      />
    </div>
  );
};

export default BookmarksPage;
