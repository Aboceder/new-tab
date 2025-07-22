const FAVORITE_ORDER_KEY = 'bookmark_favorite_order';

export class FavoriteOrderService {
  // 获取收藏的排序
  static getOrder(): string[] {
    try {
      const orderStr = localStorage.getItem(FAVORITE_ORDER_KEY);
      if (orderStr) {
        return JSON.parse(orderStr);
      }
    } catch (error) {
      console.error('Failed to parse favorite order:', error);
    }
    return [];
  }

  // 保存收藏的排序
  static saveOrder(order: string[]) {
    try {
      localStorage.setItem(FAVORITE_ORDER_KEY, JSON.stringify(order));
    } catch (error) {
      console.error('Failed to save favorite order:', error);
    }
  }

  // 添加到排序列表（新增的放在最前面）
  static addToOrder(bookmarkId: string) {
    const order = this.getOrder();
    if (!order.includes(bookmarkId)) {
      // 新添加的书签放在最前面
      order.unshift(bookmarkId);
      this.saveOrder(order);
    }
  }

  // 从排序列表移除
  static removeFromOrder(bookmarkId: string) {
    const order = this.getOrder();
    const index = order.indexOf(bookmarkId);
    if (index > -1) {
      order.splice(index, 1);
      this.saveOrder(order);
    }
  }

  // 更新排序
  static updateOrder(draggedId: string, targetId: string, position: 'before' | 'after') {
    let order = this.getOrder();
    
    // 如果拖动的书签不在排序列表中，添加它
    if (!order.includes(draggedId)) {
      order.push(draggedId);
    }
    
    // 如果目标书签不在排序列表中，添加它
    if (!order.includes(targetId)) {
      order.push(targetId);
    }
    
    // 如果拖动的书签和目标书签是同一个，不需要更新
    if (draggedId === targetId) {
      return false;
    }
    
    const draggedIndex = order.indexOf(draggedId);
    const targetIndex = order.indexOf(targetId);

    if (draggedIndex === -1 || targetIndex === -1) {
      return false;
    }

    // 移除拖动的项
    order.splice(draggedIndex, 1);

    // 重新计算目标位置的索引（因为数组已经改变）
    let newIndex = order.indexOf(targetId);
    if (position === 'after') {
      newIndex += 1;
    }

    // 插入到新位置
    order.splice(newIndex, 0, draggedId);
    this.saveOrder(order);
    
    console.log('Updated order:', {
      draggedId,
      targetId,
      position,
      oldIndex: draggedIndex,
      newIndex,
      order
    });
    
    return true;
  }

  // 根据排序列表对书签进行排序
  static sortBookmarks<T extends { id: string, dateAdded?: number }>(bookmarks: T[]): T[] {
    const order = this.getOrder();
    if (order.length === 0) {
      // 如果没有自定义排序，按添加时间倒序
      return [...bookmarks].sort((a, b) => (b.dateAdded || 0) - (a.dateAdded || 0));
    }

    // 创建一个映射表来快速查找索引
    const orderMap = new Map<string, number>();
    order.forEach((id, index) => {
      orderMap.set(id, index);
    });

    // 排序书签
    return [...bookmarks].sort((a, b) => {
      const indexA = orderMap.get(a.id) ?? Number.MAX_SAFE_INTEGER;
      const indexB = orderMap.get(b.id) ?? Number.MAX_SAFE_INTEGER;
      
      // 如果都在排序列表中，按照排序列表的顺序
      if (indexA !== Number.MAX_SAFE_INTEGER && indexB !== Number.MAX_SAFE_INTEGER) {
        return indexA - indexB;
      }
      
      // 如果只有一个在排序列表中，排序列表中的排在前面
      if (indexA !== Number.MAX_SAFE_INTEGER) return -1;
      if (indexB !== Number.MAX_SAFE_INTEGER) return 1;
      
      // 如果都不在排序列表中，按添加时间倒序
      return (b.dateAdded || 0) - (a.dateAdded || 0);
    });
  }

  // 清理不存在的书签ID
  static cleanup(existingIds: Set<string>) {
    const order = this.getOrder();
    const cleanedOrder = order.filter(id => existingIds.has(id));
    if (cleanedOrder.length !== order.length) {
      this.saveOrder(cleanedOrder);
    }
  }
}
