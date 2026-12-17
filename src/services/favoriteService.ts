import { STORAGE_KEYS } from '@/lib/storage';

type FavoritesListener = (favorites: Set<string>) => void;

// 收藏服务，用于管理喜欢的书签
export class FavoriteService {
  private static cache: Set<string> | null = null;
  private static listeners = new Set<FavoritesListener>();

  private static read(): Set<string> {
    if (this.cache) return this.cache;
    try {
      const stored = localStorage.getItem(STORAGE_KEYS.favorites);
      const parsed: unknown = stored ? JSON.parse(stored) : [];
      this.cache = new Set(Array.isArray(parsed) ? parsed.map(String) : []);
    } catch (error) {
      console.error('Failed to load favorites:', error);
      this.cache = new Set();
    }
    return this.cache;
  }

  // 获取所有收藏的书签ID
  static getFavorites(): Set<string> {
    return new Set(this.read());
  }

  // 保存收藏的书签ID
  private static saveFavorites(favorites: Set<string>): void {
    this.cache = new Set(favorites);
    try {
      localStorage.setItem(STORAGE_KEYS.favorites, JSON.stringify(Array.from(favorites)));
    } catch (error) {
      console.error('Failed to save favorites:', error);
    }
    const snapshot = new Set(favorites);
    this.listeners.forEach(listener => listener(snapshot));
  }

  // 添加收藏
  static addFavorite(bookmarkId: string): void {
    const favorites = new Set(this.read());
    favorites.add(bookmarkId);
    this.saveFavorites(favorites);
  }

  // 移除收藏
  static removeFavorite(bookmarkId: string): void {
    const favorites = new Set(this.read());
    if (!favorites.delete(bookmarkId)) return;
    this.saveFavorites(favorites);
  }

  // 切换收藏状态
  static toggleFavorite(bookmarkId: string): boolean {
    const favorites = new Set(this.read());
    const isFavorited = !favorites.has(bookmarkId);
    if (isFavorited) {
      favorites.add(bookmarkId);
    } else {
      favorites.delete(bookmarkId);
    }
    this.saveFavorites(favorites);
    return isFavorited;
  }

  // 检查是否已收藏
  static isFavorite(bookmarkId: string): boolean {
    return this.read().has(bookmarkId);
  }

  // 清空所有收藏
  static clearFavorites(): void {
    this.cache = new Set();
    localStorage.removeItem(STORAGE_KEYS.favorites);
    this.listeners.forEach(listener => listener(new Set()));
  }

  // 订阅收藏变化，返回取消订阅函数
  static subscribe(listener: FavoritesListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }
}
