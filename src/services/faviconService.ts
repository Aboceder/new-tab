interface FaviconCache {
  url: string;
  timestamp: number;
  dataUrl?: string;
}

class FaviconService {
  private static CACHE_KEY = 'favicon_cache';
  private static LOADING_QUEUE = new Map<string, Promise<string | undefined>>();
  private static MAX_CONCURRENT_REQUESTS = 5;
  private static currentRequests = 0;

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
        <rect width="32" height="32" rx="4" fill="hsl(${hue}, 70%, 50%)"/>
        <text x="16" y="22" font-family="Arial, sans-serif" font-size="18" font-weight="bold" 
              text-anchor="middle" fill="white">${letter}</text>
      </svg>
    `;
    
    return `data:image/svg+xml;base64,${btoa(svg)}`;
  }

  // 尝试多个favicon服务
  private static async tryFaviconServices(domain: string): Promise<string | undefined> {
    const services = [
      `https://www.google.com/s2/favicons?sz=64&domain=${domain}`,
      `https://icons.duckduckgo.com/ip3/${domain}.ico`,
      `https://${domain}/favicon.ico`,
    ];

    for (const service of services) {
      try {
        // 等待队列空闲
        while (this.currentRequests >= this.MAX_CONCURRENT_REQUESTS) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        this.currentRequests++;
        
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        
        const response = await Promise.race([
          fetch(service, { 
            mode: 'cors',
            signal: controller.signal
          }),
          new Promise<Response>((_, reject) => 
            setTimeout(() => reject(new Error('Timeout')), 3000)
          )
        ]);
        
        clearTimeout(timeoutId);

        this.currentRequests--;

        if (response.ok) {
          const blob = await response.blob();
          if (blob.size > 0) {
            return new Promise((resolve) => {
              const reader = new FileReader();
              reader.onloadend = () => resolve(reader.result as string);
              reader.readAsDataURL(blob);
            });
          }
        }
      } catch (error) {
        this.currentRequests--;
        // 继续尝试下一个服务
      }
    }
    
    return undefined;
  }

  // 获取favicon
  public static async getFavicon(url: string): Promise<string> {
    const domain = this.getDomain(url);
    if (!domain) {
      return this.generateDefaultIcon(url);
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
  public static async preloadFavicons(urls: string[]) {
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
