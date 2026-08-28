import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Search, Bookmark, ChevronRight, Folder } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { BookmarkService } from '@/services/bookmarkService';
import type { BookmarkFolder, BookmarkItem } from '@/types/chrome-bookmarks';
import { cn } from '@/lib/utils';
import { FavoriteService } from '@/services/favoriteService';
import { toast } from '@/lib/toast';
import EditBookmarkDialog from '@/components/EditBookmarkDialog';
import BookmarkCard from '@/components/BookmarkCard';
import { Heart } from 'lucide-react';

// 搜索引擎配置（百度图标后续替换 public/baidu.svg 即可）
const SEARCH_ENGINES = {
  google: {
    name: 'Google',
    icon: '/google.svg',
    buildUrl: (q: string) => `https://www.google.com/search?q=${encodeURIComponent(q)}`,
  },
  baidu: {
    name: '百度',
    icon: '/baidu.svg',
    buildUrl: (q: string) => `https://www.baidu.com/s?wd=${encodeURIComponent(q)}`,
  },
} as const;

type SearchEngine = keyof typeof SEARCH_ENGINES;

const BookmarksPage: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchEngine, setSearchEngine] = useState<SearchEngine>(() => {
    return localStorage.getItem('search-engine') === 'baidu' ? 'baidu' : 'google';
  });
  const [folders, setFolders] = useState<BookmarkFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(() => {
    // 恢复上次选中的文件夹标签
    return sessionStorage.getItem('bookmarks-selected-folder') || null;
  });
  const [bookmarks, setBookmarks] = useState<BookmarkItem[]>([]);
  const [bookmarkGroups, setBookmarkGroups] = useState<Array<{ folder: BookmarkFolder & { path: string[] }, bookmarks: BookmarkItem[] }>>([]);
  const [searchResults, setSearchResults] = useState<BookmarkItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<BookmarkItem | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);
  const tagContainerRef = React.useRef<HTMLDivElement>(null);
  const searchInputRef = React.useRef<HTMLInputElement>(null);
  // 键盘导航：当前选中的搜索结果索引（-1 表示未选中）
  const [selectedIndex, setSelectedIndex] = useState(-1);

  // 加载收藏的书签
  const loadFavoriteBookmarks = useCallback(async () => {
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
        
        // 按收藏时间倒序
        favoriteBookmarks.sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));
        setBookmarks(favoriteBookmarks);
      }
    } catch (error) {
      console.error('Failed to load favorite bookmarks:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // 加载文件夹
  useEffect(() => {
    const loadFolders = async () => {
      try {
        const allFolders = await BookmarkService.getAllFolders();
        setFolders(allFolders);
        // 上次选中的文件夹已不存在时，回退到收藏
        const savedFolder = sessionStorage.getItem('bookmarks-selected-folder');
        if (savedFolder && !allFolders.some(f => f.id === savedFolder)) {
          setSelectedFolder(null);
        }
      } catch (error) {
        console.error('Failed to load folders:', error);
      } finally {
        setIsLoading(false);
      }
    };
    loadFolders();
  }, []);


  // 记住选中的文件夹标签（sessionStorage：同一标签页跳转后返回时恢复，新开标签页默认收藏视图）
  // 同时清理旧版本存在 localStorage 的残留数据
  useEffect(() => {
    localStorage.removeItem('bookmarks-selected-folder');
  }, []);

  useEffect(() => {
    if (selectedFolder) {
      sessionStorage.setItem('bookmarks-selected-folder', selectedFolder);
    } else {
      sessionStorage.removeItem('bookmarks-selected-folder');
    }
  }, [selectedFolder]);

  // 加载选中文件夹的书签或收藏的书签
  useEffect(() => {
    if (!selectedFolder && !searchQuery) {
      // 显示收藏的书签
      loadFavoriteBookmarks();
    } else if (selectedFolder && !searchQuery) {
      loadBookmarksByFolder(selectedFolder);
    }
  }, [selectedFolder, searchQuery, loadFavoriteBookmarks]);

  const loadBookmarksByFolder = async (folderId: string) => {
    setIsLoading(true);
    try {
      const groups = await BookmarkService.getBookmarksByFolderGrouped(folderId);
      // 每个分组内按收藏时间倒序
      groups.forEach(group => {
        group.bookmarks.sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));
      });
      setBookmarkGroups(groups);
      // 为了兼容现有逻辑，将所有书签合并到一个数组
      const allBookmarks = groups.flatMap(group => group.bookmarks);
      allBookmarks.sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));
      setBookmarks(allBookmarks);
    } catch (error) {
      console.error('Failed to load bookmarks:', error);
    } finally {
      setIsLoading(false);
    }
  };

  // 搜索处理
  const handleSearch = useCallback(async (query: string) => {
    setSearchQuery(query);
    setSelectedIndex(-1);
    
    if (!query.trim()) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    setIsSearching(true);
    try {
      const results = await BookmarkService.searchBookmarks(query);
      // 按收藏时间倒序
      results.sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));
      setSearchResults(results);
    } catch (error) {
      console.error('Search failed:', error);
    } finally {
      setIsSearching(false);
    }
  }, []);

  // 清空搜索框
  const clearSearch = useCallback(() => {
    setSearchQuery('');
    setSearchResults([]);
    setIsSearching(false);
    setSelectedIndex(-1);
  }, []);

  // 切换搜索引擎（Google ⇄ 百度）
  const toggleSearchEngine = () => {
    const next: SearchEngine = searchEngine === 'google' ? 'baidu' : 'google';
    setSearchEngine(next);
    localStorage.setItem('search-engine', next);
  };

  // 判断是否为网址（含协议、域名形式的点号，或 localhost），避免误判普通搜索词
  const looksLikeUrl = (q: string) => {
    if (/\s/.test(q)) return false;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(q)) return true; // 带协议
    if (/^\d+(\.\d+)*$/.test(q)) return false; // 纯数字如 3.14
    return /^localhost(:\d+)?(\/|$)/.test(q) || /^[^\s]+\.[^\s]{2,}$/.test(q);
  };

  // 使用当前引擎进行网页搜索；输入网址则直接打开
  const handleWebSearch = () => {
    if (!searchQuery.trim()) return;
    const q = searchQuery.trim();
    if (looksLikeUrl(q)) {
      // 直接跳转，不要先清空搜索框（会触发闪烁回收藏视图）
      window.location.href = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(q) ? q : `https://${q}`;
      return;
    }
    window.location.href = SEARCH_ENGINES[searchEngine].buildUrl(q);
  };

  // 全局快捷键：/ 或 Cmd/Ctrl+K 聚焦搜索框
  React.useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.key === 'k' || e.key === 'K') && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        searchInputRef.current?.focus();
        searchInputRef.current?.select();
      } else if (e.key === '/' && !(e.target instanceof HTMLElement && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.isContentEditable))) {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  // 键盘选中的结果滚动到可视区域
  React.useEffect(() => {
    if (selectedIndex < 0) return;
    document.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  // 使用 useMemo 缓存显示的书签，避免不必要的重新计算
  const displayBookmarks = useMemo(() => {
    return searchQuery ? searchResults : bookmarks;
  }, [searchQuery, searchResults, bookmarks]);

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
        
        // 重新加载书签列表以确保数据同步
        if (searchQuery) {
          // 如果在搜索状态，重新执行搜索
          await handleSearch(searchQuery);
        } else if (!selectedFolder) {
          // 如果在收藏视图，重新加载收藏
          await loadFavoriteBookmarks();
        } else {
          // 如果在文件夹视图，重新加载文件夹内容
          await loadBookmarksByFolder(selectedFolder);
        }
        
        toast.success('书签已更新');
      } catch (error) {
        console.error('Failed to update bookmark:', error);
        toast.error('更新书签失败');
      }
    }
  };

  // 删除书签
  const handleDeleteBookmark = useCallback(async (bookmark: BookmarkItem) => {
    if (typeof chrome !== 'undefined' && chrome.bookmarks) {
      try {
        await chrome.bookmarks.remove(bookmark.id);
        
        // 从收藏中移除（如果存在）
        if (FavoriteService.isFavorite(bookmark.id)) {
          FavoriteService.removeFavorite(bookmark.id);
        }
        
        // 重新加载书签列表
        if (searchQuery) {
          // 如果在搜索状态，重新执行搜索
          await handleSearch(searchQuery);
        } else if (!selectedFolder) {
          // 如果在收藏视图，重新加载收藏
          await loadFavoriteBookmarks();
        } else {
          // 如果在文件夹视图，检查文件夹是否还有书签
          const folderBookmarks = await BookmarkService.getBookmarksByFolder(selectedFolder);
          
          if (folderBookmarks.length === 0) {
            // 如果文件夹已经空了，删除该文件夹
            try {
              await chrome.bookmarks.remove(selectedFolder);
              // 重新加载文件夹列表
              const allFolders = await BookmarkService.getAllFolders();
              setFolders(allFolders);
              
              // 选择第一个有书签的文件夹或收藏
              const firstFolderWithBookmarks = allFolders.find(f => f.count > 0);
              if (firstFolderWithBookmarks) {
                setSelectedFolder(firstFolderWithBookmarks.id);
              } else {
                setSelectedFolder(null);
                await loadFavoriteBookmarks();
              }
              
              toast.success('空文件夹已自动删除');
            } catch (folderError) {
              console.error('Failed to delete empty folder:', folderError);
            }
          } else {
            // 重新加载文件夹内容
            await loadBookmarksByFolder(selectedFolder);
          }
        }
        
        // 更新文件夹列表以刷新计数
        const allFolders = await BookmarkService.getAllFolders();
        setFolders(allFolders);
        
        toast.success('书签已删除');
      } catch (error) {
        console.error('Failed to delete bookmark:', error);
        toast.error('删除书签失败');
      }
    }
  }, [selectedFolder, searchQuery, loadFavoriteBookmarks, loadBookmarksByFolder, handleSearch]);

  // 处理书签点击
  const handleBookmarkClick = useCallback((bookmark: BookmarkItem) => {
    if (typeof chrome !== 'undefined' && chrome.tabs) {
      chrome.tabs.update({ url: bookmark.url });
    } else {
      window.location.href = bookmark.url;
    }
  }, []);

  // 处理切换收藏
  const handleToggleFavorite = useCallback(async (bookmark: BookmarkItem) => {
    const isFavorited = FavoriteService.toggleFavorite(bookmark.id);
    toast.success(isFavorited ? '已添加到收藏' : '已取消收藏');
    
    // 如果在收藏视图中，需要刷新列表
    if (!selectedFolder) {
      await loadFavoriteBookmarks();
    }
  }, [selectedFolder, loadFavoriteBookmarks]);

  // 处理拖放书签到文件夹
  const handleMoveBookmarkToFolder = useCallback(async (bookmarkId: string, targetFolderId: string | null) => {
    if (typeof chrome !== 'undefined' && chrome.bookmarks) {
      try {
        // 如果目标是收藏，只添加到收藏而不移动
        if (targetFolderId === null) {
          const bookmark = bookmarks.find(b => b.id === bookmarkId) || 
                         searchResults.find(b => b.id === bookmarkId);
          if (bookmark) {
            const isFavorited = FavoriteService.toggleFavorite(bookmarkId);
            if (isFavorited) {
              toast.success('已添加到收藏');
            }
          }
          return;
        }

        // 先清除拖动状态
        setDragOverFolder(null);
        
        // 移动书签到新文件夹
        await chrome.bookmarks.move(bookmarkId, { parentId: targetFolderId });
        
        // 刷新当前文件夹的书签列表
        if (selectedFolder) {
          await loadBookmarksByFolder(selectedFolder);
        } else {
          await loadFavoriteBookmarks();
        }
        
        // 刷新文件夹列表以更新计数
        const allFolders = await BookmarkService.getAllFolders();
        setFolders(allFolders);
        
        toast.success('书签已移动');
      } catch (error) {
        console.error('Failed to move bookmark:', error);
        toast.error('移动书签失败');
      }
    }
  }, [selectedFolder, bookmarks, searchResults, loadBookmarksByFolder, loadFavoriteBookmarks]);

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
                ref={searchInputRef}
                type="text"
                placeholder="搜索书签或输入关键词...（/ 或 ⌘K 聚焦）"
                value={searchQuery}
                onChange={(e) => handleSearch(e.target.value)}
                className="pl-12 pr-12 h-12 text-base rounded-2xl border-border/70 bg-card shadow-sm focus-visible:shadow-md focus-visible:ring-2 focus-visible:ring-primary/20 focus-visible:border-primary/50 transition-all"
                onKeyDown={(e) => {
                  // 检查是否正在使用输入法（composition状态）
                  if (e.nativeEvent.isComposing || e.key === 'Process') {
                    return;
                  }
                  
                  // 有搜索结果时，上下键选择、回车打开选中的书签
                  if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && searchQuery && displayBookmarks.length > 0) {
                    e.preventDefault();
                    const delta = e.key === 'ArrowDown' ? 1 : -1;
                    setSelectedIndex(prev => {
                      const next = prev + delta;
                      if (next < 0) return displayBookmarks.length - 1;
                      if (next >= displayBookmarks.length) return 0;
                      return next;
                    });
                    return;
                  }
                  
                  if (e.key === 'Enter') {
                    // 选中了搜索结果则直接打开，否则走网址直开/网页搜索
                    const selected = searchQuery && selectedIndex >= 0 ? displayBookmarks[selectedIndex] : null;
                    if (selected) {
                      handleBookmarkClick(selected);
                    } else {
                      handleWebSearch();
                    }
                  } else if (e.key === 'Escape') {
                    clearSearch();
                  }
                }}
              />
              <Button
                size="icon"
                variant="ghost"
                onClick={toggleSearchEngine}
                title={`当前引擎：${SEARCH_ENGINES[searchEngine].name}，点击切换`}
                className="absolute right-1 top-1/2 -translate-y-1/2 h-10 w-10 rounded-full hover:bg-transparent"
              >
                <img
                  src={SEARCH_ENGINES[searchEngine].icon}
                  alt={SEARCH_ENGINES[searchEngine].name}
                  className="h-5 w-5"
                />
              </Button>
            </div>
          </div>

          {/* 文件夹标签 */}
          {!searchQuery && (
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
                      dragOverFolder === 'favorites' && "text-primary"
                    )}
                    onClick={() => setSelectedFolder(null)}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setDragOverFolder('favorites');
                    }}
                    onDragLeave={() => setDragOverFolder(null)}
                    onDrop={(e) => {
                      e.preventDefault();
                      const bookmarkId = e.dataTransfer.getData('bookmarkId');
                      if (bookmarkId) {
                        handleMoveBookmarkToFolder(bookmarkId, null);
                      }
                      setDragOverFolder(null);
                    }}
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
                      onClick={() => setSelectedFolder(folder.id)}
                      onDragOver={(e) => {
                        e.preventDefault();
                        setDragOverFolder(folder.id);
                      }}
                      onDragLeave={() => setDragOverFolder(null)}
                      onDrop={(e) => {
                        e.preventDefault();
                        const bookmarkId = e.dataTransfer.getData('bookmarkId');
                        if (bookmarkId) {
                          handleMoveBookmarkToFolder(bookmarkId, folder.id);
                        }
                        setDragOverFolder(null);
                      }}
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
          )}
        </div>
      </div>

      {/* 可滚动的内容区域 */}
      <div className="flex-1 overflow-y-auto relative scrollbar-hide">
        {/* 顶部渐变遮罩 */}
        <div className="sticky top-0 h-6 bg-gradient-to-b from-background to-transparent pointer-events-none z-10" />
        
        <div className="container mx-auto px-6 pb-6 max-w-7xl">
          {/* 书签内容 */}
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-muted-foreground">加载中...</div>
            </div>
          ) : searchQuery && displayBookmarks.length > 0 ? (
            // 搜索结果视图
            <div 
              key="search-results"
              className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-4 gap-y-8 animate-in fade-in duration-700"
            >
              {displayBookmarks.map((bookmark, idx) => (
                <BookmarkCard
                  key={bookmark.id}
                  bookmark={bookmark}
                  onEdit={handleEditBookmark}
                  onDelete={handleDeleteBookmark}
                  onToggleFavorite={handleToggleFavorite}
                  onClick={handleBookmarkClick}
                  draggable={false}
                  highlighted={idx === selectedIndex}
                  showFolderPath
                />
              ))}
            </div>
          ) : !searchQuery && selectedFolder && bookmarkGroups.length > 0 ? (
            // 分组显示视图
            <div className="space-y-8">
              {bookmarkGroups.map((group, groupIndex) => (
                <div key={`${group.folder.id}-${groupIndex}`} className="animate-in fade-in duration-700">
                  {/* 分组标题 - 只有包含子文件夹的才显示路径导航 */}
                  {group.folder.path.length > 1 && (
                    <div className="flex items-center gap-2 mb-4">
                      <Folder className="h-4 w-4 text-muted-foreground" />
                      <div className="flex items-center gap-1 text-sm font-medium">
                        {group.folder.path.map((segment, index) => (
                          <React.Fragment key={index}>
                            {index > 0 && <ChevronRight className="h-3 w-3 text-muted-foreground" />}
                            <span className={index === group.folder.path.length - 1 ? "text-foreground" : "text-muted-foreground"}>
                              {segment}
                            </span>
                          </React.Fragment>
                        ))}
                      </div>
                    </div>
                  )}
                  
                  {/* 该分组的书签 */}
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-4 gap-y-8">
                    {group.bookmarks.map((bookmark) => (
                      <BookmarkCard
                        key={bookmark.id}
                        bookmark={bookmark}
                        onEdit={handleEditBookmark}
                        onDelete={handleDeleteBookmark}
                        onToggleFavorite={handleToggleFavorite}
                        onClick={handleBookmarkClick}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          ) : !searchQuery && !selectedFolder && displayBookmarks.length > 0 ? (
            // 收藏视图 - 按收藏时间倒序
            <div
              key="favorites"
              className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-x-4 gap-y-8 animate-in fade-in duration-700"
            >
              {displayBookmarks.map((bookmark) => (
                <BookmarkCard
                  key={bookmark.id}
                  bookmark={bookmark}
                  onEdit={handleEditBookmark}
                  onDelete={handleDeleteBookmark}
                  onToggleFavorite={handleToggleFavorite}
                  onClick={handleBookmarkClick}
                />
              ))}
            </div>
          ) : (
            // 空状态
            <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
              <div className="mb-5 flex h-16 w-16 items-center justify-center rounded-2xl border border-border/60 bg-card shadow-sm">
                <Bookmark className="h-7 w-7 opacity-60" />
              </div>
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
