import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Label } from '@/components/ui/label';
import { Palette, Sun, Moon, Monitor } from 'lucide-react';
import { toast } from '@/lib/toast';
import { applyPrimaryColor, applyThemeMode, getPrimaryColor, getThemeMode, type ThemeMode } from '@/lib/theme';
import CollapsibleCard, { type SettingsSection } from '@/components/settings/CollapsibleCard';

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

const SettingsPage = () => {
  const [primaryHue, setPrimaryHue] = useState<string>(() => getPrimaryColor());
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getThemeMode());
  // 默认全部折叠
  const [openSections, setOpenSections] = useState<Record<SettingsSection, boolean>>({
    appearance: false,
    theme: false,
  });

  const toggleSection = (id: SettingsSection) => {
    setOpenSections((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  // 切换明暗模式
  const handleModeChange = (mode: ThemeMode) => {
    setThemeMode(mode);
    applyThemeMode(mode);
  };

  // 应用主题色
  const applyThemeColor = (color: string, showToast: boolean = true) => {
    applyPrimaryColor(color);
    setPrimaryHue(color);

    if (showToast) {
      toast.success('主题色已更新');
    }
  };

  const isPresetColor = presetColors.some(color => color.cssVar === primaryHue);
  const isCustomColor = !isPresetColor && Boolean(primaryHue);

  return (
    // 全宽滚动容器：两侧空白也能滚；scrollbar-hide 隐藏滚动条
    <div className="h-full overflow-y-auto scrollbar-hide">
      <div className="container mx-auto py-8 px-4 max-w-4xl">
        <div className="mb-8">
          <h1 className="text-3xl font-bold">设置</h1>
          <p className="text-muted-foreground mt-2">自定义您的应用体验</p>
        </div>

        <div className="space-y-4 pb-20">
          <CollapsibleCard
            id="appearance"
            open={openSections.appearance}
            onToggle={toggleSection}
            icon={Sun}
            title="外观模式"
            description="选择浅色、深色，或跟随系统设置"
          >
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
          </CollapsibleCard>

          <CollapsibleCard
            id="theme"
            open={openSections.theme}
            onToggle={toggleSection}
            icon={Palette}
            title="主题设置"
            description="选择您喜欢的主题色，让界面更加个性化"
          >
            <div className="space-y-6">
              <div>
                <div className="flex flex-wrap gap-9">
                  {presetColors.map((color) => (
                    <button
                      key={color.label}
                      onClick={() => applyThemeColor(color.cssVar)}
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

                  <label
                    htmlFor="color-picker"
                    className={`
                      relative w-10 h-10 rounded-full border-2 transition-all cursor-pointer flex items-center justify-center hover:scale-110
                      ${isCustomColor
                        ? 'border-primary ring-2 ring-primary ring-offset-2'
                        : 'border-dashed border-border hover:border-primary'
                      }
                    `}
                    title="自定义颜色"
                    style={{
                      backgroundColor: isCustomColor ? primaryHue : 'transparent'
                    }}
                  >
                    <Palette className={`w-5 h-5 ${isCustomColor ? 'text-white' : 'text-muted-foreground'}`} />
                    <input
                      id="color-picker"
                      type="color"
                      onChange={(e) => applyThemeColor(e.target.value)}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                    />
                  </label>
                </div>
              </div>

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
            </div>
          </CollapsibleCard>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
