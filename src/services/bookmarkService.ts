import type {
  ChromeBookmark,
  BookmarkFolder,
  BookmarkItem,
  BookmarkGroup,
} from '@/types/chrome-bookmarks';
import { getMockBookmarks } from './bookmarkMock';

// Chrome 书签树根级容器，不计入文件夹路径
const ROOT_TITLES = new Set([
  'Bookmarks Bar', '书签栏',
  'Other Bookmarks', '其他书签',
  'Mobile Bookmarks', '移动设备书签',
]);

export class BookmarkService {
  private static treePromise: Promise<ChromeBookmark[]> | null = null;
  private static listenersBound = false;

  // 是否运行在 Chrome 扩展环境中
  private static isExtensionEnv(): boolean {
    return typeof chrome !== 'undefined' && !!chrome.bookmarks;
  }

  // 书签树变更时让缓存失效，保证外部（如书签管理器）的修改也能被读到
  private static bindInvalidationListeners(): void {
    if (this.listenersBound || !this.isExtensionEnv()) return;
    this.listenersBound = true;
    const invalidate = () => this.invalidateCache();
    chrome.bookmarks.onCreated.addListener(invalidate);
    chrome.bookmarks.onChanged.addListener(invalidate);
    chrome.bookmarks.onMoved.addListener(invalidate);
    chrome.bookmarks.onRemoved.addListener(invalidate);
    chrome.bookmarks.onChildrenReordered.addListener(invalidate);
    chrome.bookmarks.onImportEnded.addListener(invalidate);
  }

  private static invalidateCache(): void {
    this.treePromise = null;
  }

  private static async fetchTree(): Promise<ChromeBookmark[]> {
    if (!this.isExtensionEnv()) {
      return getMockBookmarks();
    }
    this.bindInvalidationListeners();
    return chrome.bookmarks.getTree();
  }

  // 获取所有书签（缓存整棵树，避免重复调用 getTree）
  static async getAllBookmarks(forceRefresh = false): Promise<ChromeBookmark[]> {
    if (forceRefresh) this.invalidateCache();
    if (!this.treePromise) {
      this.treePromise = this.fetchTree().catch((error) => {
        this.treePromise = null;
        throw error;
      });
    }
    return this.treePromise;
  }

  // 获取所有文件夹（只返回书签栏下的一级文件夹）
  static async getAllFolders(): Promise<BookmarkFolder[]> {
    const allBookmarks = await this.getAllBookmarks();
    const folders: BookmarkFolder[] = [];

    const bookmarksBar = allBookmarks[0]?.children?.find(
      node => node.title === 'Bookmarks Bar' || node.title === '书签栏'
    );

    if (bookmarksBar?.children) {
      bookmarksBar.children.forEach((node) => {
        if (!node.url && node.children) {
          folders.push({
            id: node.id,
            title: node.title || 'Untitled Folder',
            count: this.countBookmarks(node.children),
          });
        }
      });
    }

    return folders;
  }

  // 计算文件夹中的书签数量
  private static countBookmarks(nodes: ChromeBookmark[]): number {
    let count = 0;
    nodes.forEach((node) => {
      if (node.url) {
        count++;
      } else if (node.children) {
        count += this.countBookmarks(node.children);
      }
    });
    return count;
  }

  private static findFolderNode(nodes: ChromeBookmark[], folderId: string): ChromeBookmark | null {
    for (const node of nodes) {
      if (node.id === folderId) return node;
      if (node.children) {
        const found = this.findFolderNode(node.children, folderId);
        if (found) return found;
      }
    }
    return null;
  }

  private static toBookmarkItem(node: ChromeBookmark, path?: string[]): BookmarkItem {
    return {
      id: node.id,
      title: node.title,
      url: node.url ?? '',
      parentId: node.parentId ?? '',
      dateAdded: node.dateAdded,
      index: node.index,
      ...(path ? { path } : {}),
    };
  }

  // 递归提取书签
  private static extractBookmarks(nodes: ChromeBookmark[], bookmarks: BookmarkItem[]): void {
    nodes.forEach((node) => {
      if (node.url) {
        bookmarks.push(this.toBookmarkItem(node));
      } else if (node.children) {
        this.extractBookmarks(node.children, bookmarks);
      }
    });
  }

  // 获取文件夹下的所有书签（包含子文件夹）
  static async getBookmarksByFolder(folderId: string): Promise<BookmarkItem[]> {
    const allBookmarks = await this.getAllBookmarks();
    const folder = this.findFolderNode(allBookmarks, folderId);
    const bookmarks: BookmarkItem[] = [];
    if (folder?.children) {
      this.extractBookmarks(folder.children, bookmarks);
    }
    return bookmarks;
  }

  // 获取文件夹下所有层级的书签（按子文件夹分组）
  static async getBookmarksByFolderGrouped(folderId: string): Promise<BookmarkGroup[]> {
    const allBookmarks = await this.getAllBookmarks();
    const target = this.findFolderNode(allBookmarks, folderId);
    if (!target?.children) return [];

    const currentFolderName = target.title || 'Untitled';
    const children = target.children;
    const hasSubFolders = children.some(child => !child.url && child.children);
    const groups: BookmarkGroup[] = [];
    const directBookmarks: BookmarkItem[] = [];

    children.forEach((child) => {
      if (child.url) {
        directBookmarks.push(this.toBookmarkItem(child));
      } else if (child.children) {
        const subBookmarks: BookmarkItem[] = [];
        this.extractBookmarks(child.children, subBookmarks);
        if (subBookmarks.length > 0) {
          const subTitle = child.title || 'Untitled Folder';
          groups.push({
            folder: {
              id: child.id,
              title: subTitle,
              count: this.countBookmarks(child.children),
              path: [currentFolderName, subTitle],
            },
            bookmarks: subBookmarks,
          });
        }
      }
    });

    if (directBookmarks.length > 0) {
      groups.push({
        folder: {
          id: folderId,
          title: currentFolderName,
          count: directBookmarks.length,
          path: hasSubFolders ? [currentFolderName] : [],
        },
        bookmarks: directBookmarks,
      });
    }

    return groups;
  }

  // 搜索书签（标题 / URL），结果附带所在文件夹路径
  static async searchBookmarks(query: string): Promise<BookmarkItem[]> {
    const trimmed = query.trim();
    if (!trimmed) return [];

    const allBookmarks = await this.getAllBookmarks();
    const lowerQuery = trimmed.toLowerCase();
    const results: BookmarkItem[] = [];

    const pathMap = new Map<string, string[]>();
    const buildPathIndex = (nodes: ChromeBookmark[], path: string[]) => {
      nodes.forEach((node) => {
        if (node.url) {
          pathMap.set(node.id, path);
        } else if (node.children) {
          const isRoot = !node.title || ROOT_TITLES.has(node.title);
          buildPathIndex(node.children, isRoot ? path : [...path, node.title]);
        }
      });
    };
    buildPathIndex(allBookmarks, []);

    const searchInNodes = (nodes: ChromeBookmark[]) => {
      nodes.forEach((node) => {
        if (node.url) {
          const titleMatch = node.title.toLowerCase().includes(lowerQuery);
          const urlMatch = node.url.toLowerCase().includes(lowerQuery);
          if (titleMatch || urlMatch) {
            results.push(this.toBookmarkItem(node, pathMap.get(node.id) || []));
          }
        }
        if (node.children) {
          searchInNodes(node.children);
        }
      });
    };

    searchInNodes(allBookmarks);
    return results;
  }

  // 获取所有书签项（仅 URL）
  static async getAllBookmarkItems(): Promise<BookmarkItem[]> {
    const allBookmarks = await this.getAllBookmarks();
    const bookmarkItems: BookmarkItem[] = [];
    this.extractBookmarks(allBookmarks, bookmarkItems);
    return bookmarkItems;
  }

  // ---- 书签写操作（成功后失效缓存，开发环境返回 false） ----

  static async updateBookmark(id: string, changes: { title: string; url: string }): Promise<boolean> {
    if (!this.isExtensionEnv()) return false;
    await chrome.bookmarks.update(id, changes);
    this.invalidateCache();
    return true;
  }

  static async removeBookmark(id: string): Promise<boolean> {
    if (!this.isExtensionEnv()) return false;
    await chrome.bookmarks.remove(id);
    this.invalidateCache();
    return true;
  }

  static async moveBookmark(id: string, parentId: string): Promise<boolean> {
    if (!this.isExtensionEnv()) return false;
    await chrome.bookmarks.move(id, { parentId });
    this.invalidateCache();
    return true;
  }

  // 系统根文件夹（根节点 / 书签栏 / 其他书签 / 移动设备书签）不参与自动删除
  private static isRootFolder(node: ChromeBookmark): boolean {
    return !node.parentId || node.parentId === '0' || ROOT_TITLES.has(node.title);
  }

  // 收集文件夹下所有后代文件夹 id（后序：先子后父）
  private static collectDescendantFolderIds(folder: ChromeBookmark, ids: string[]): void {
    (folder.children ?? []).forEach((child) => {
      if (!child.url && child.children) {
        this.collectDescendantFolderIds(child, ids);
        ids.push(child.id);
      }
    });
  }

  /**
   * 删除书签后，自下而上清理不再包含任何书签的文件夹（包括空的子文件夹）。
   * 只使用 remove（仅能删除空文件夹），不会误删仍含书签的文件夹。
   * 返回被删除的文件夹 id 列表。
   */
  static async pruneEmptyFolders(startFolderId: string | undefined): Promise<string[]> {
    const removedIds: string[] = [];
    if (!startFolderId || !this.isExtensionEnv()) return removedIds;

    try {
      let currentId: string | undefined = startFolderId;
      while (currentId) {
        const tree = await this.getAllBookmarks(true);
        const folder = this.findFolderNode(tree, currentId);
        if (!folder || folder.url || this.isRootFolder(folder)) break;

        // 子树里还有书签，说明不算空文件夹，停止向上清理
        if (this.countBookmarks(folder.children ?? []) > 0) break;

        const descendantFolderIds: string[] = [];
        this.collectDescendantFolderIds(folder, descendantFolderIds);

        let failed = false;
        for (const folderId of [...descendantFolderIds, folder.id]) {
          try {
            const removed = await this.removeBookmark(folderId);
            if (!removed) {
              failed = true;
              break;
            }
            removedIds.push(folderId);
          } catch (error) {
            console.error('Failed to remove empty folder:', error);
            failed = true;
            break;
          }
        }
        if (failed) break;

        currentId = folder.parentId;
      }
    } catch (error) {
      console.error('Failed to prune empty folders:', error);
    }

    return removedIds;
  }
}
