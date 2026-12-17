import { useState, useEffect, useCallback, useRef, type KeyboardEvent } from 'react';
import { BookmarkService } from '@/services/bookmarkService';
import { FavoriteService } from '@/services/favoriteService';
import { useFavorites } from '@/hooks/useFavorites';
import { STORAGE_KEYS } from '@/lib/storage';
import {
  SEARCH_ENGINES,
  getSearchEngine,
  saveSearchEngine,
  looksLikeUrl,
  hasProtocol,
  type SearchEngine,
} from '@/lib/search';
import { toast } from '@/lib/toast';
import EditBookmarkDialog from '@/components/EditBookmarkDialog';
import SearchBar from '@/components/bookmarks/SearchBar';
import FolderTabs from '@/components/bookmarks/FolderTabs';
import BookmarkGrid from '@/components/bookmarks/BookmarkGrid';
import FolderGroups from '@/components/bookmarks/FolderGroups';
import EmptyState from '@/components/bookmarks/EmptyState';
import type { BookmarkFolder, BookmarkItem, BookmarkGroup } from '@/types/chrome-bookmarks';

const SEARCH_DEBOUNCE_MS = 120;

const BookmarksPage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [searchEngine, setSearchEngine] = useState<SearchEngine>(() => getSearchEngine());
  const [folders, setFolders] = useState<BookmarkFolder[]>([]);
  const [selectedFolder, setSelectedFolder] = useState<string | null>(() => {
    // 恢复上次选中的文件夹标签
    return sessionStorage.getItem(STORAGE_KEYS.selectedFolder) || null;
  });
  const [favoriteBookmarks, setFavoriteBookmarks] = useState<BookmarkItem[]>([]);
  const [bookmarkGroups, setBookmarkGroups] = useState<BookmarkGroup[]>([]);
  const [searchResults, setSearchResults] = useState<BookmarkItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSearching, setIsSearching] = useState(false);
  const [editingBookmark, setEditingBookmark] = useState<BookmarkItem | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [dragOverFolder, setDragOverFolder] = useState<string | null>(null);
  const [selectedIndex, setSelectedIndex] = useState(-1);
  const [searchRefreshToken, setSearchRefreshToken] = useState(0);
  const searchInputRef = useRef<HTMLInputElement>(null);
  // 视图加载的请求序号，避免快速切换文件夹时旧请求覆盖新结果
  const loadRequestId = useRef(0);

  const favorites = useFavorites();
  const isFavorite = useCallback((id: string) => favorites.has(id), [favorites]);

  const reloadFolders = useCallback(async (): Promise<BookmarkFolder[]> => {
    try {
      const allFolders = await BookmarkService.getAllFolders();
      setFolders(allFolders);
      return allFolders;
    } catch (error) {
      console.error('Failed to load folders:', error);
      return [];
    }
  }, []);

  // 加载文件夹列表，并校验上次选中的文件夹是否还存在
  useEffect(() => {
    let cancelled = false;
    const loadFolders = async () => {
      try {
        const allFolders = await BookmarkService.getAllFolders();
        if (cancelled) return;
        setFolders(allFolders);
        const savedFolder = sessionStorage.getItem(STORAGE_KEYS.selectedFolder);
        if (savedFolder && !allFolders.some(f => f.id === savedFolder)) {
          setSelectedFolder(null);
        }
      } catch (error) {
        console.error('Failed to load folders:', error);
      }
    };
    loadFolders();
    return () => {
      cancelled = true;
    };
  }, []);

  // 记住选中的文件夹标签（sessionStorage：同一标签页跳转后返回时恢复，新开标签页默认收藏视图）
  useEffect(() => {
    if (selectedFolder) {
      sessionStorage.setItem(STORAGE_KEYS.selectedFolder, selectedFolder);
    } else {
      sessionStorage.removeItem(STORAGE_KEYS.selectedFolder);
    }
  }, [selectedFolder]);

  // 加载收藏的书签
  const loadFavoriteBookmarks = useCallback(async () => {
    const requestId = ++loadRequestId.current;
    setIsLoading(true);
    try {
      const favoriteIds = FavoriteService.getFavorites();
      if (favoriteIds.size === 0) {
        if (requestId === loadRequestId.current) setFavoriteBookmarks([]);
        return;
      }
      const allBookmarks = await BookmarkService.getAllBookmarkItems();
      if (requestId !== loadRequestId.current) return;
      const favoriteItems = allBookmarks
        .filter(bookmark => favoriteIds.has(bookmark.id))
        // 按收藏时间倒序
        .sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));
      setFavoriteBookmarks(favoriteItems);
    } catch (error) {
      console.error('Failed to load favorite bookmarks:', error);
    } finally {
      if (requestId === loadRequestId.current) setIsLoading(false);
    }
  }, []);

  // 加载选中文件夹的书签（按子文件夹分组）
  const loadBookmarksByFolder = useCallback(async (folderId: string) => {
    const requestId = ++loadRequestId.current;
    setIsLoading(true);
    try {
      const groups = await BookmarkService.getBookmarksByFolderGrouped(folderId);
      if (requestId !== loadRequestId.current) return;
      // 每个分组内按收藏时间倒序
      setBookmarkGroups(groups.map(group => ({
        ...group,
        bookmarks: [...group.bookmarks].sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0)),
      })));
    } catch (error) {
      console.error('Failed to load bookmarks:', error);
    } finally {
      if (requestId === loadRequestId.current) setIsLoading(false);
    }
  }, []);

  // 加载选中文件夹的书签或收藏的书签
  useEffect(() => {
    if (searchQuery) return;
    if (selectedFolder) {
      loadBookmarksByFolder(selectedFolder);
    } else {
      loadFavoriteBookmarks();
    }
  }, [selectedFolder, searchQuery, loadBookmarksByFolder, loadFavoriteBookmarks]);

  // 搜索（防抖 + 取消过期请求）
  useEffect(() => {
    const query = searchQuery.trim();
    setSelectedIndex(-1);

    if (!query) {
      setSearchResults([]);
      setIsSearching(false);
      return;
    }

    let cancelled = false;
    setIsSearching(true);
    const timer = window.setTimeout(async () => {
      try {
        const results = await BookmarkService.searchBookmarks(query);
        if (cancelled) return;
        // 按收藏时间倒序
        results.sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));
        setSearchResults(results);
      } catch (error) {
        console.error('Search failed:', error);
      } finally {
        if (!cancelled) setIsSearching(false);
      }
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [searchQuery, searchRefreshToken]);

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
    saveSearchEngine(next);
  };

  // 使用当前引擎进行网页搜索；输入网址则直接打开
  const handleWebSearch = () => {
    if (!searchQuery.trim()) return;
    const q = searchQuery.trim();
    if (looksLikeUrl(q)) {
      // 直接跳转，不要先清空搜索框（会触发闪烁回收藏视图）
      window.location.href = hasProtocol(q) ? q : `https://${q}`;
      return;
    }
    window.location.href = SEARCH_ENGINES[searchEngine].buildUrl(q);
  };

  // 全局快捷键：/ 或 Cmd/Ctrl+K 聚焦搜索框
  useEffect(() => {
    const handler = (e: globalThis.KeyboardEvent) => {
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
  useEffect(() => {
    if (selectedIndex < 0) return;
    document.querySelector('[data-selected]')?.scrollIntoView({ block: 'nearest' });
  }, [selectedIndex]);

  // 重新加载当前视图（搜索 / 文件夹 / 收藏）
  const refreshCurrentView = useCallback(async () => {
    if (searchQuery) {
      setSearchRefreshToken(token => token + 1);
    } else if (selectedFolder) {
      await loadBookmarksByFolder(selectedFolder);
    } else {
      await loadFavoriteBookmarks();
    }
  }, [searchQuery, selectedFolder, loadBookmarksByFolder, loadFavoriteBookmarks]);

  // 编辑书签
  const handleEditBookmark = useCallback((bookmark: BookmarkItem) => {
    setEditingBookmark(bookmark);
    setIsEditDialogOpen(true);
  }, []);

  // 保存编辑的书签
  const handleSaveBookmark = useCallback(async (updatedBookmark: BookmarkItem) => {
    try {
      const updated = await BookmarkService.updateBookmark(updatedBookmark.id, {
        title: updatedBookmark.title,
        url: updatedBookmark.url,
      });
      if (!updated) return;
      await refreshCurrentView();
      toast.success('书签已更新');
    } catch (error) {
      console.error('Failed to update bookmark:', error);
      toast.error('更新书签失败');
    }
  }, [refreshCurrentView]);

  // 删除书签
  const handleDeleteBookmark = useCallback(async (bookmark: BookmarkItem) => {
    try {
      const removed = await BookmarkService.removeBookmark(bookmark.id);
      if (!removed) return;

      // 从收藏中移除（如果存在）
      if (FavoriteService.isFavorite(bookmark.id)) {
        FavoriteService.removeFavorite(bookmark.id);
      }

      // 清理因此变空的文件夹（书签所在文件夹及其空祖先/空子文件夹）
      const removedFolderIds = await BookmarkService.pruneEmptyFolders(bookmark.parentId);
      const currentFolderRemoved = Boolean(selectedFolder && removedFolderIds.includes(selectedFolder));

      if (searchQuery) {
        // 如果在搜索状态，重新执行搜索
        await refreshCurrentView();
      } else if (!selectedFolder) {
        // 如果在收藏视图，重新加载收藏
        await loadFavoriteBookmarks();
      } else if (currentFolderRemoved) {
        // 当前文件夹被清空删除，切换到第一个有书签的文件夹或收藏
        const allFolders = await reloadFolders();
        const firstFolderWithBookmarks = allFolders.find(f => f.count > 0);
        if (firstFolderWithBookmarks) {
          setSelectedFolder(firstFolderWithBookmarks.id);
        } else {
          setSelectedFolder(null);
          await loadFavoriteBookmarks();
        }
      } else {
        // 重新加载文件夹内容
        await loadBookmarksByFolder(selectedFolder);
      }

      if (removedFolderIds.length > 0) {
        toast.success('空文件夹已自动删除');
      }

      // 更新文件夹列表以刷新计数
      await reloadFolders();
      toast.success('书签已删除');
    } catch (error) {
      console.error('Failed to delete bookmark:', error);
      toast.error('删除书签失败');
    }
  }, [searchQuery, selectedFolder, refreshCurrentView, loadFavoriteBookmarks, loadBookmarksByFolder, reloadFolders]);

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
    if (!selectedFolder && !searchQuery) {
      await loadFavoriteBookmarks();
    }
  }, [selectedFolder, searchQuery, loadFavoriteBookmarks]);

  // 处理拖放书签到文件夹
  const handleMoveBookmarkToFolder = useCallback(async (bookmarkId: string, targetFolderId: string | null) => {
    try {
      // 如果目标是收藏，只添加到收藏而不移动
      if (targetFolderId === null) {
        const knownBookmark =
          favoriteBookmarks.some(b => b.id === bookmarkId) ||
          searchResults.some(b => b.id === bookmarkId) ||
          bookmarkGroups.some(group => group.bookmarks.some(b => b.id === bookmarkId));
        if (knownBookmark) {
          const isFavorited = FavoriteService.toggleFavorite(bookmarkId);
          if (isFavorited) {
            toast.success('已添加到收藏');
          }
          if (!selectedFolder && !searchQuery) {
            await loadFavoriteBookmarks();
          }
        }
        return;
      }

      // 先清除拖动状态
      setDragOverFolder(null);

      const moved = await BookmarkService.moveBookmark(bookmarkId, targetFolderId);
      if (!moved) return;

      // 刷新当前文件夹的书签列表
      if (selectedFolder) {
        await loadBookmarksByFolder(selectedFolder);
      } else {
        await loadFavoriteBookmarks();
      }

      // 刷新文件夹列表以更新计数
      await reloadFolders();
      toast.success('书签已移动');
    } catch (error) {
      console.error('Failed to move bookmark:', error);
      toast.error('移动书签失败');
    }
  }, [favoriteBookmarks, searchResults, bookmarkGroups, selectedFolder, searchQuery, loadBookmarksByFolder, loadFavoriteBookmarks, reloadFolders]);

  const handleSearchKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    // 检查是否正在使用输入法（composition 状态）
    if (e.nativeEvent.isComposing || e.key === 'Process') {
      return;
    }

    // 有搜索结果时，上下键选择、回车打开选中的书签
    if ((e.key === 'ArrowDown' || e.key === 'ArrowUp') && searchQuery && searchResults.length > 0) {
      e.preventDefault();
      const delta = e.key === 'ArrowDown' ? 1 : -1;
      setSelectedIndex(prev => {
        const next = prev + delta;
        if (next < 0) return searchResults.length - 1;
        if (next >= searchResults.length) return 0;
        return next;
      });
      return;
    }

    if (e.key === 'Enter') {
      // 选中了搜索结果则直接打开，否则走网址直开/网页搜索
      const selected = searchQuery && selectedIndex >= 0 ? searchResults[selectedIndex] : null;
      if (selected) {
        handleBookmarkClick(selected);
      } else {
        handleWebSearch();
      }
    } else if (e.key === 'Escape') {
      clearSearch();
    }
  };

  return (
    <div className="h-screen flex flex-col">
      {/* 固定的顶部区域 */}
      <div className="flex-shrink-0 bg-background sticky top-0 z-20">
        <div className="container mx-auto px-6 pt-6 max-w-7xl">
          <SearchBar
            inputRef={searchInputRef}
            value={searchQuery}
            onChange={setSearchQuery}
            onKeyDown={handleSearchKeyDown}
            engine={searchEngine}
            onToggleEngine={toggleSearchEngine}
          />

          {/* 文件夹标签 */}
          {!searchQuery && (
            <FolderTabs
              folders={folders}
              selectedFolder={selectedFolder}
              dragOverFolder={dragOverFolder}
              onSelectFolder={setSelectedFolder}
              onDragOverFolderChange={setDragOverFolder}
              onDropOnFolder={handleMoveBookmarkToFolder}
            />
          )}
        </div>
      </div>

      {/* 可滚动的内容区域 */}
      <div className="flex-1 overflow-y-auto relative scrollbar-hide">
        {/* 顶部渐变遮罩 */}
        <div className="sticky top-0 h-6 bg-gradient-to-b from-background to-transparent pointer-events-none z-10" />

        <div className="container mx-auto px-6 pb-6 max-w-7xl">
          {isLoading ? (
            <div className="flex items-center justify-center py-20">
              <div className="text-muted-foreground">加载中...</div>
            </div>
          ) : searchQuery && searchResults.length > 0 ? (
            // 搜索结果视图
            <BookmarkGrid
              key="search-results"
              className="animate-in fade-in duration-700"
              bookmarks={searchResults}
              isFavorite={isFavorite}
              onEdit={handleEditBookmark}
              onDelete={handleDeleteBookmark}
              onToggleFavorite={handleToggleFavorite}
              onClick={handleBookmarkClick}
              draggable={false}
              selectedIndex={selectedIndex}
              showFolderPath
            />
          ) : !searchQuery && selectedFolder && bookmarkGroups.length > 0 ? (
            // 分组显示视图
            <FolderGroups
              groups={bookmarkGroups}
              isFavorite={isFavorite}
              onEdit={handleEditBookmark}
              onDelete={handleDeleteBookmark}
              onToggleFavorite={handleToggleFavorite}
              onClick={handleBookmarkClick}
            />
          ) : !searchQuery && !selectedFolder && favoriteBookmarks.length > 0 ? (
            // 收藏视图 - 按收藏时间倒序
            <BookmarkGrid
              key="favorites"
              className="animate-in fade-in duration-700"
              bookmarks={favoriteBookmarks}
              isFavorite={isFavorite}
              onEdit={handleEditBookmark}
              onDelete={handleDeleteBookmark}
              onToggleFavorite={handleToggleFavorite}
              onClick={handleBookmarkClick}
            />
          ) : (
            <EmptyState searchQuery={searchQuery} selectedFolder={selectedFolder} />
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
