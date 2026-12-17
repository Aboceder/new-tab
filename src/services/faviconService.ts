// Favicon 服务
// 扩展环境：直接使用 Chrome 内置图标库（与书签管理器同源，Chrome 自行管理缓存）
// 开发环境：直连 Cloudflare Worker 图标服务，不做本地缓存
class FaviconService {
  private static WORKER_API = 'https://favicon-server.aboceder.workers.dev/api';

  // 是否运行在 Chrome 扩展环境中
  private static isExtensionEnv(): boolean {
    return typeof chrome !== 'undefined' && !!chrome.runtime?.id;
  }

  // 使用 Chrome 内置 favicon 服务
  public static getChromeFaviconUrl(url: string, size: number = 64): string {
    return chrome.runtime.getURL(
      `_favicon/?pageUrl=${encodeURIComponent(url)}&size=${size}`
    );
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
    const domain = this.getDomain(url);
    return `${this.WORKER_API}?url=${encodeURIComponent(`https://${domain}`)}`;
  }

  // 获取 favicon（无效网址回退到域名首字母图标）
  public static getFavicon(url: string, size: number = 64): string {
    if (!this.getDomain(url)) {
      return this.generateDefaultIcon(url);
    }
    return this.getFaviconUrlSync(url, size);
  }
}

export default FaviconService;
