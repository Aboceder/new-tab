interface FaviconCache {
  url: string;
  timestamp: number;
  dataUrl?: string;
}

class FaviconService {
  private static CACHE_KEY = 'favicon_cache';
  private static LOADING_QUEUE = new Map<string, Promise<string | undefined>>();
  private static MAX_CONCURRENT_REQUESTS = 5;

  // 是否运行在 Chrome 扩展环境中
  private static isExtensionEnv(): boolean {
    return typeof chrome !== 'undefined' && !!chrome.runtime?.id;
  }

  // 使用 Chrome 内置 favicon 服务（读取浏览器本地图标库，与书签管理器同源）
  public static getChromeFaviconUrl(url: string, size: number = 64): string {
    return chrome.runtime.getURL(
      `_favicon/?pageUrl=${encodeURIComponent(url)}&size=${size}`
    );
  }

  // 获取缓存
  private static getCache(): Map<string, FaviconCache> {
    try {
      const cached = localStorage.getItem(this.CACHE_KEY);
      if (cached) {
        const data = JSON.parse(cached);
        return new Map(Object.entries(data));
      }
    } catch (error) {
      console.error('Failed to load favicon cache:', error);
    }
    return new Map();
  }

  // 保存缓存
  private static saveCache(cache: Map<string, FaviconCache>) {
    try {
      const data = Object.fromEntries(cache);
      localStorage.setItem(this.CACHE_KEY, JSON.stringify(data));
    } catch (error) {
      console.error('Failed to save favicon cache:', error);
      // 如果存储空间不足，清理过期缓存
      this.cleanExpiredCache();
    }
  }

  // 清理过期缓存（由于设置为永不过期，此方法主要用于空间不足时的清理）
  private static cleanExpiredCache() {
    const cache = this.getCache();
    let cleaned = false;
    
    // 如果缓存数量超过1000，删除最旧的20%
    if (cache.size > 1000) {
      const entries = Array.from(cache.entries());
      entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
      const toDelete = Math.floor(cache.size * 0.2);
      
      for (let i = 0; i < toDelete; i++) {
        cache.delete(entries[i][0]);
        cleaned = true;
      }
    }
    
    if (cleaned) {
      this.saveCache(cache);
    }
  }

  // 获取域名
  private static getDomain(url: string): string {
    try {
      return new URL(url).hostname;
    } catch {
      return '';
    }
  }

  // 生成默认图标（使用域名首字母）
  private static generateDefaultIcon(url: string): string {
    const domain = this.getDomain(url);
    const letter = domain.charAt(0).toUpperCase() || '?';
    
    // 生成基于域名的颜色
    let hash = 0;
    for (let i = 0; i < domain.length; i++) {
      hash = domain.charCodeAt(i) + ((hash << 5) - hash);
    }
    const hue = Math.abs(hash) % 360;
    
    // 创建SVG
    const svg = `
      <svg width="32" height="32" xmlns="http://www.w3.org/2000/svg">
        <circle cx="16" cy="16" r="16" fill="hsl(${hue}, 70%, 50%)"/>
        <text x="16" y="22" font-family="Arial, sans-serif" font-size="18" font-weight="bold" 
              text-anchor="middle" fill="white">${letter}</text>
      </svg>
    `;
    
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  }

  // 同步获取图标 URL（用于拖拽图像等无法等待异步加载的场景）
  public static getFaviconUrlSync(url: string, size: number = 16): string {
    if (this.isExtensionEnv()) {
      return this.getChromeFaviconUrl(url, size);
    }
    return `https://www.google.com/s2/favicons?domain=${this.getDomain(url)}&sz=${size}`;
  }

  // 尝试获取favicon
  private static async tryFaviconServices(domain: string): Promise<string | undefined> {
    try {
      // 使用自定义的 favicon 服务
      const fullUrl = `https://${domain}`;
      const apiUrl = `https://favicon-server.aboceder.workers.dev/api?url=${encodeURIComponent(fullUrl)}`;
      
      const response = await fetch(apiUrl);
      if (response.ok) {
        const blob = await response.blob();
        // 检查是否是有效的图片
        if (blob.size > 0 && blob.type.startsWith('image/')) {
          return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onloadend = () => {
              const result = reader.result as string;
              // 检查是否是有效的 base64 图片
              if (result && result.startsWith('data:')) {
                resolve(result);
              } else {
                reject(new Error('Invalid image data'));
              }
            };
            reader.onerror = reject;
            reader.readAsDataURL(blob);
          });
        }
      } else if (response.status === 404) {
        console.debug(`Favicon not found for ${domain}`);
      } else {
        console.debug(`Failed to fetch favicon for ${domain}: ${response.status}`);
      }
    } catch (error) {
      console.debug(`Error fetching favicon for ${domain}:`, error);
    }
    
    return undefined;
  }

  // 获取favicon
  public static async getFavicon(url: string): Promise<string> {
    const domain = this.getDomain(url);
    if (!domain) {
      return this.generateDefaultIcon(url);
    }

    // 扩展环境：直接使用 Chrome 内置 favicon 服务，无需网络请求和本地缓存
    if (this.isExtensionEnv()) {
      return this.getChromeFaviconUrl(url);
    }

    // 检查是否正在加载
    const loading = this.LOADING_QUEUE.get(domain);
    if (loading) {
      const result = await loading;
      return result || this.generateDefaultIcon(url);
    }

    // 检查缓存（永不过期）
    const cache = this.getCache();
    const cached = cache.get(domain);
    if (cached && cached.dataUrl) {
      return cached.dataUrl;
    }
    if (cached) {
      return this.generateDefaultIcon(url);
    }

    // 创建加载任务
    const loadingPromise = this.tryFaviconServices(domain).then(dataUrl => {
      // 保存到缓存
      const cache = this.getCache();
      cache.set(domain, {
        url: domain,
        timestamp: Date.now(),
        dataUrl
      });
      this.saveCache(cache);
      
      // 清理加载队列
      this.LOADING_QUEUE.delete(domain);
      
      return dataUrl;
    }).catch(() => {
      // 失败也要缓存，避免重复请求
      const cache = this.getCache();
      cache.set(domain, {
        url: domain,
        timestamp: Date.now()
      });
      this.saveCache(cache);
      
      this.LOADING_QUEUE.delete(domain);
      return undefined;
    });

    this.LOADING_QUEUE.set(domain, loadingPromise);
    const result = await loadingPromise;
    return result || this.generateDefaultIcon(url);
  }

  // 预加载favicon
  public static async preloadFavicons(urls: string[], forceReload: boolean = false) {
    // 扩展环境直接使用 Chrome 图标库，无需预加载
    if (this.isExtensionEnv()) return;

    // 如果需要强制重新加载，先清除相关缓存
    if (forceReload) {
      const cache = this.getCache();
      const domains = new Set<string>();
      
      // 收集所有需要重新加载的域名
      urls.forEach(url => {
        const domain = this.getDomain(url);
        if (domain) {
          domains.add(domain);
        }
      });
      
      // 从缓存中删除这些域名
      let modified = false;
      domains.forEach(domain => {
        if (cache.has(domain)) {
          cache.delete(domain);
          modified = true;
        }
      });
      
      if (modified) {
        this.saveCache(cache);
      }
    }
    
    // 批量预加载，但限制并发数
    const chunks = [];
    for (let i = 0; i < urls.length; i += this.MAX_CONCURRENT_REQUESTS) {
      chunks.push(urls.slice(i, i + this.MAX_CONCURRENT_REQUESTS));
    }

    for (const chunk of chunks) {
      await Promise.allSettled(chunk.map(url => this.getFavicon(url)));
    }
  }

  // 清理所有缓存
  public static clearCache() {
    localStorage.removeItem(this.CACHE_KEY);
    this.LOADING_QUEUE.clear();
  }

  // 删除特定URL的缓存
  public static removeCacheForUrl(url: string) {
    const domain = this.getDomain(url);
    if (!domain) return;
    
    const cache = this.getCache();
    if (cache.has(domain)) {
      cache.delete(domain);
      this.saveCache(cache);
    }
  }

  // 批量删除缓存
  public static removeCacheForUrls(urls: string[]) {
    const cache = this.getCache();
    let modified = false;
    
    urls.forEach(url => {
      const domain = this.getDomain(url);
      if (domain && cache.has(domain)) {
        cache.delete(domain);
        modified = true;
      }
    });
    
    if (modified) {
      this.saveCache(cache);
    }
  }

  // 清理未被引用的favicon缓存
  public static async cleanupUnreferencedCache(bookmarkUrls: string[]) {
    const cache = this.getCache();
    const referencedDomains = new Set<string>();
    
    // 收集所有被引用的域名
    bookmarkUrls.forEach(url => {
      const domain = this.getDomain(url);
      if (domain) {
        referencedDomains.add(domain);
      }
    });
    
    // 删除未被引用的缓存
    let modified = false;
    let cleanedCount = 0;
    cache.forEach((_, domain) => {
      if (!referencedDomains.has(domain)) {
        cache.delete(domain);
        modified = true;
        cleanedCount++;
      }
    });
    
    if (modified) {
      this.saveCache(cache);
      console.log(`Cleaned up ${cleanedCount} unreferenced favicon caches, ${cache.size} remaining`);
    }
  }

  // 获取缓存统计信息
  public static getCacheStats() {
    const cache = this.getCache();
    const totalSize = JSON.stringify(Object.fromEntries(cache)).length;
    return {
      count: cache.size,
      sizeInBytes: totalSize,
      sizeInKB: (totalSize / 1024).toFixed(2),
      sizeInMB: (totalSize / 1024 / 1024).toFixed(2)
    };
  }
}

export default FaviconService;
