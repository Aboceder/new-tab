import { FavoriteOrderService } from './favoriteOrderService';

// 收藏服务，用于管理喜欢的书签
export class FavoriteService {
  private static STORAGE_KEY = 'favorite_bookmarks';

  // 获取所有收藏的书签ID
  static getFavorites(): Set<string> {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (stored) {
        return new Set(JSON.parse(stored));
      }
    } catch (error) {
      console.error('Failed to load favorites:', error);
    }
    return new Set();
  }

  // 保存收藏的书签ID
  private static saveFavorites(favorites: Set<string>): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(Array.from(favorites)));
    } catch (error) {
      console.error('Failed to save favorites:', error);
    }
  }

  // 添加收藏
  static addFavorite(bookmarkId: string): void {
    const favorites = this.getFavorites();
    favorites.add(bookmarkId);
    this.saveFavorites(favorites);
    // 同时添加到排序列表
    FavoriteOrderService.addToOrder(bookmarkId);
  }

  // 移除收藏
  static removeFavorite(bookmarkId: string): void {
    const favorites = this.getFavorites();
    favorites.delete(bookmarkId);
    this.saveFavorites(favorites);
    // 同时从排序列表移除
    FavoriteOrderService.removeFromOrder(bookmarkId);
  }

  // 切换收藏状态
  static toggleFavorite(bookmarkId: string): boolean {
    const favorites = this.getFavorites();
    if (favorites.has(bookmarkId)) {
      favorites.delete(bookmarkId);
      this.saveFavorites(favorites);
      // 从排序列表移除
      FavoriteOrderService.removeFromOrder(bookmarkId);
      return false;
    } else {
      favorites.add(bookmarkId);
      this.saveFavorites(favorites);
      // 添加到排序列表
      FavoriteOrderService.addToOrder(bookmarkId);
      return true;
    }
  }

  // 检查是否已收藏
  static isFavorite(bookmarkId: string): boolean {
    return this.getFavorites().has(bookmarkId);
  }

  // 清空所有收藏
  static clearFavorites(): void {
    localStorage.removeItem(this.STORAGE_KEY);
    // 同时清空排序
    FavoriteOrderService.saveOrder([]);
  }
}
