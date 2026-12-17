import { useEffect, useState } from 'react';
import { FavoriteService } from '@/services/favoriteService';

/** 订阅收藏变化，返回当前收藏的书签 id 集合 */
export function useFavorites(): Set<string> {
  const [favorites, setFavorites] = useState<Set<string>>(() => FavoriteService.getFavorites());

  useEffect(() => FavoriteService.subscribe(setFavorites), []);

  return favorites;
}
