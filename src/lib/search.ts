import { STORAGE_KEYS } from '@/lib/storage';

// 搜索引擎配置（百度图标后续替换 public/baidu.svg 即可）
export const SEARCH_ENGINES = {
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

export type SearchEngine = keyof typeof SEARCH_ENGINES;

export function getSearchEngine(): SearchEngine {
  return localStorage.getItem(STORAGE_KEYS.searchEngine) === 'baidu' ? 'baidu' : 'google';
}

export function saveSearchEngine(engine: SearchEngine): void {
  localStorage.setItem(STORAGE_KEYS.searchEngine, engine);
}

// 判断是否为网址（含协议、域名形式的点号，或 localhost），避免误判普通搜索词
export function looksLikeUrl(q: string): boolean {
  if (/\s/.test(q)) return false;
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(q)) return true; // 带协议
  if (/^\d+(\.\d+)*$/.test(q)) return false; // 纯数字如 3.14
  return /^localhost(:\d+)?(\/|$)/.test(q) || /^[^\s]+\.[^\s]{2,}$/.test(q);
}

export function hasProtocol(q: string): boolean {
  return /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(q);
}
