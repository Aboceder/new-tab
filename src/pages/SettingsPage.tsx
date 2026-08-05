import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Palette, Database, Trash2, Sun, Moon, Monitor } from 'lucide-react';
import { toast } from '@/lib/toast';
import { applyPrimaryColor, applyThemeMode, getThemeMode, type ThemeMode } from '@/lib/theme';
import { BookmarkService } from '@/services/bookmarkService';
import FaviconService from '@/services/faviconService';

// 预设的主题色
const presetColors = [
  { name: '默认', cssVar: 'rgb(20, 20, 20)', label: 'Default' },
  { name: '红色', cssVar: 'rgb(239, 68, 68)', label: 'Red' },
  { name: '橙色', cssVar: 'rgb(249, 115, 22)', label: 'Orange' },
  { name: '黄色', cssVar: 'rgb(234, 179, 8)', label: 'Yellow' },
  { name: '绿色', cssVar: 'rgb(34, 197, 94)', label: 'Green' },
  { name: '青色', cssVar: 'rgb(6, 182, 212)', label: 'Cyan' },
  { name: '蓝色', cssVar: 'rgb(59, 130, 246)', label: 'Blue' },
  { name: '紫色', cssVar: 'rgb(168, 85, 247)', label: 'Purple' },
  { name: '粉色', cssVar: 'rgb(236, 72, 153)', label: 'Pink' },
  { name: '玫瑰色', cssVar: 'rgb(244, 63, 94)', label: 'Rose' },
];

const SettingsPage: React.FC = () => {
  const [primaryHue, setPrimaryHue] = useState('');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getThemeMode());
  const [isCleaningCache, setIsCleaningCache] = useState(false);
  const [cacheStats, setCacheStats] = useState<{ count: number; sizeInKB: string } | null>(null);

  // 切换明暗模式
  const handleModeChange = (mode: ThemeMode) => {
    setThemeMode(mode);
    applyThemeMode(mode);
  };

  // 应用主题色
  const applyThemeColorFromCSS = (color: string, showToast: boolean = true) => {
    applyPrimaryColor(color);
    setPrimaryHue(color);

    if (showToast) {
      toast.success('主题色已更新');
    }
  };


  // 从 localStorage 恢复主题设置
  useEffect(() => {
    const savedColor = localStorage.getItem('theme-primary-hue');
    if (savedColor !== null) {
      applyThemeColorFromCSS(savedColor, false); // 不显示 toast
    }
    // 初始化时获取缓存统计
    updateCacheStats();
  }, []);

  // 更新缓存统计信息
  const updateCacheStats = () => {
    const stats = FaviconService.getCacheStats();
    setCacheStats(stats);
  };

  // 重新加载图标并清理未使用的缓存
  const handleReloadAndCleanupCache = async () => {
    setIsCleaningCache(true);
    try {
      // 获取所有书签URL
      const allBookmarks = await BookmarkService.getAllBookmarkItems();
      const allUrls = allBookmarks.map(bookmark => bookmark.url);

      // 清理未引用的缓存
      await FaviconService.cleanupUnreferencedCache(allUrls);

      // 预加载所有书签的图标（强制重新获取）
      await FaviconService.preloadFavicons(allUrls, true);

      // 更新缓存统计信息
      updateCacheStats();

      toast.success('已重新加载图标并清理未使用的缓存');
    } catch (error) {
      console.error('Failed to reload favicons and cleanup cache:', error);
      toast.error('重新加载图标失败');
    } finally {
      setIsCleaningCache(false);
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold">设置</h1>
        <p className="text-muted-foreground mt-2">自定义您的应用体验</p>
      </div>

      <div className="space-y-6">
        {/* 外观模式卡片 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Sun className="w-5 h-5" />
              外观模式
            </CardTitle>
            <CardDescription>
              选择浅色、深色，或跟随系统设置
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex gap-2">
              {([
                { mode: 'light' as ThemeMode, label: '浅色', icon: Sun },
                { mode: 'dark' as ThemeMode, label: '深色', icon: Moon },
                { mode: 'system' as ThemeMode, label: '跟随系统', icon: Monitor },
              ]).map(({ mode, label, icon: Icon }) => (
                <Button
                  key={mode}
                  variant={themeMode === mode ? 'default' : 'outline'}
                  className="flex-1"
                  onClick={() => handleModeChange(mode)}
                >
                  <Icon className="w-4 h-4 mr-2" />
                  {label}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* 主题设置卡片 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Palette className="w-5 h-5" />
              主题设置
            </CardTitle>
            <CardDescription>
              选择您喜欢的主题色，让界面更加个性化
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* 预设颜色 */}
            <div>
              <div className="flex flex-wrap gap-9">
                {presetColors.map((color) => (
                  <button
                    key={color.label}
                    onClick={() => applyThemeColorFromCSS(color.cssVar)}
                    className={`
                      relative w-10 h-10 rounded-full border-2 transition-all
                      hover:scale-110 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary
                      ${primaryHue === color.cssVar ? 'border-primary ring-2 ring-primary ring-offset-2' : 'border-border'}
                    `}
                    style={{
                      backgroundColor: color.cssVar
                    }}
                    title={color.name}
                  >
                    {primaryHue === color.cssVar && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <svg className="w-4 h-4 text-white" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    )}
                  </button>
                ))}
                
                {/* 自定义颜色取色器 */}
                <label
                  htmlFor="color-picker"
                  className={`
                    relative w-10 h-10 rounded-full border-2 transition-all cursor-pointer flex items-center justify-center hover:scale-110
                    ${!presetColors.some(color => color.cssVar === primaryHue) && primaryHue ? 
                      'border-primary ring-2 ring-primary ring-offset-2' : 
                      'border-dashed border-border hover:border-primary'
                    }
                  `}
                  title="自定义颜色"
                  style={{
                    backgroundColor: !presetColors.some(color => color.cssVar === primaryHue) && primaryHue ? primaryHue : 'transparent'
                  }}
                >
                  <Palette className={`w-5 h-5 ${!presetColors.some(color => color.cssVar === primaryHue) && primaryHue ? 'text-white' : 'text-muted-foreground'}`} />
                  <input
                    id="color-picker"
                    type="color"
                    onChange={(e) => applyThemeColorFromCSS(e.target.value)}
                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* 预览区域 */}
            <Separator />
            <div>
              <Label className="text-base mb-3 block">预览</Label>
              <div className="p-4 rounded-lg border bg-card">
                <div className="space-y-3">
                  <div className="flex gap-2">
                    <Button className="flex-1">Primary</Button>
                    <Button variant="secondary" className="flex-1">Secondary</Button>
                    <Button variant="outline" className="flex-1">Outline</Button>
                  </div>
                  <div className="flex gap-2">
                    <div className="h-2 flex-1 rounded bg-primary" />
                    <div className="h-2 flex-1 rounded bg-secondary" />
                    <div className="h-2 flex-1 rounded bg-muted" />
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* 图标缓存管理 */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="w-5 h-5" />
              图标缓存管理
            </CardTitle>
            <CardDescription>
              管理书签网站的图标缓存，清理未使用的缓存以释放存储空间
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {cacheStats && (
              <div className="p-4 rounded-lg border bg-muted/50">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">缓存数量</p>
                    <p className="text-lg font-semibold">{cacheStats.count} 个</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">占用空间</p>
                    <p className="text-lg font-semibold">{cacheStats.sizeInKB} KB</p>
                  </div>
                </div>
              </div>
            )}
            
            <Button 
              className="w-full" 
              variant="outline"
              disabled={isCleaningCache}
              onClick={handleReloadAndCleanupCache}
            >
              <Trash2 className="w-4 h-4 mr-2" />
              {isCleaningCache ? '正在处理...' : '重新加载图标并清理未使用的缓存'}
            </Button>
            
            <p className="text-xs text-muted-foreground text-center">
              重新获取所有书签的图标，并清理不再被引用的缓存
            </p>
          </CardContent>
        </Card>

        {/* 其他设置选项占位 */}
        <Card>
          <CardHeader>
            <CardTitle>更多设置</CardTitle>
            <CardDescription>
              更多个性化选项即将推出
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground text-center py-8">
              敬请期待...
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default SettingsPage;
