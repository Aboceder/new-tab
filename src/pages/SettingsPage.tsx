import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Separator } from '@/components/ui/separator';
import { Input } from '@/components/ui/input';
import {
  Palette,
  Sun,
  Moon,
  Monitor,
  Sparkles,
  RotateCcw,
  ChevronDown,
} from 'lucide-react';
import { toast } from '@/lib/toast';
import { applyPrimaryColor, applyThemeMode, getThemeMode, type ThemeMode } from '@/lib/theme';
import {
  DEFAULT_SPLASH_SETTINGS,
  getSplashCursorSettings,
  resetSplashCursorSettings,
  saveSplashCursorSettings,
  type SplashCursorSettings,
} from '@/lib/splashCursor';
import { cn } from '@/lib/utils';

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

type SettingsSection = 'appearance' | 'theme' | 'splash';

function Switch({
  checked,
  onCheckedChange,
  disabled = false,
  onClick,
}: {
  checked: boolean;
  onCheckedChange: (next: boolean) => void;
  disabled?: boolean;
  onClick?: (e: React.MouseEvent) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      disabled={disabled}
      onClick={(e) => {
        onClick?.(e);
        onCheckedChange(!checked);
      }}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors',
        checked ? 'bg-primary' : 'bg-muted ring-1 ring-inset ring-border',
        disabled && 'cursor-not-allowed opacity-50'
      )}
    >
      <span
        className={cn(
          'pointer-events-none block h-5 w-5 rounded-full bg-white shadow-sm transition-transform',
          // 轨道 44px，滑块 20px，左右各留 2px：关=2px，开=22px
          checked ? 'translate-x-[22px]' : 'translate-x-[2px]'
        )}
      />
    </button>
  );
}

function SliderField({
  label,
  description,
  value,
  min,
  max,
  step,
  onChange,
  disabled,
  format = (v: number) => String(v),
}: {
  label: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
  disabled?: boolean;
  format?: (value: number) => string;
}) {
  return (
    <div className={cn('space-y-2', disabled && 'opacity-50')}>
      <div className="flex items-center justify-between gap-3">
        <div>
          <Label className="text-sm">{label}</Label>
          {description && (
            <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
          )}
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {format(value)}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(Number(e.target.value))}
        className="w-full accent-primary disabled:cursor-not-allowed"
      />
    </div>
  );
}

function CollapsibleCard({
  id,
  open,
  onToggle,
  icon: Icon,
  title,
  description,
  headerRight,
  children,
}: {
  id: SettingsSection;
  open: boolean;
  onToggle: (id: SettingsSection) => void;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  description: string;
  headerRight?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <Card className="gap-0 py-0 overflow-hidden">
      <CardHeader
        role="button"
        tabIndex={0}
        aria-expanded={open}
        onClick={() => onToggle(id)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onToggle(id);
          }
        }}
        className="cursor-pointer select-none px-6 py-4 transition-colors hover:bg-muted/40"
      >
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2">
              <Icon className="w-5 h-5 shrink-0" />
              {title}
            </CardTitle>
            <CardDescription className="mt-1.5">{description}</CardDescription>
          </div>
          <div className="flex items-center gap-3 shrink-0 self-center">
            {headerRight}
            <ChevronDown
              className={cn(
                'h-5 w-5 text-muted-foreground transition-transform duration-200',
                open && 'rotate-180'
              )}
            />
          </div>
        </div>
      </CardHeader>
      {open && (
        <CardContent className="border-t px-6 pt-4 pb-5">
          {children}
        </CardContent>
      )}
    </Card>
  );
}

const SettingsPage: React.FC = () => {
  const [primaryHue, setPrimaryHue] = useState('');
  const [themeMode, setThemeMode] = useState<ThemeMode>(() => getThemeMode());
  const [splash, setSplash] = useState<SplashCursorSettings>(() => getSplashCursorSettings());
  // 默认全部折叠
  const [openSections, setOpenSections] = useState<Record<SettingsSection, boolean>>({
    appearance: false,
    theme: false,
    splash: false,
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
  const applyThemeColorFromCSS = (color: string, showToast: boolean = true) => {
    applyPrimaryColor(color);
    setPrimaryHue(color);

    if (showToast) {
      toast.success('主题色已更新');
    }
  };

  const updateSplash = (patch: Partial<SplashCursorSettings>, showToast = false) => {
    const next = saveSplashCursorSettings({ ...splash, ...patch });
    setSplash(next);
    if (showToast) {
      toast.success('鼠标特效设置已保存');
    }
  };

  const handleResetSplash = () => {
    const next = resetSplashCursorSettings();
    setSplash(next);
    toast.success('已恢复默认特效参数');
  };

  // 从 localStorage 恢复主题设置
  useEffect(() => {
    const savedColor = localStorage.getItem('theme-primary-hue');
    if (savedColor !== null) {
      applyThemeColorFromCSS(savedColor, false); // 不显示 toast
    }
  }, []);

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

          <CollapsibleCard
            id="splash"
            open={openSections.splash}
            onToggle={toggleSection}
            icon={Sparkles}
            title="鼠标流体特效"
            description="Splash Cursor：跟随鼠标的流体溅射效果，可随时开关"
            headerRight={
              <Switch
                checked={splash.enabled}
                onClick={(e) => e.stopPropagation()}
                onCheckedChange={(enabled) => {
                  updateSplash({ enabled }, true);
                }}
              />
            }
          >
            <div className={cn('space-y-6', !splash.enabled && 'opacity-60')}>
              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label className="text-sm">彩虹模式</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    开启后颜色随机循环；关闭后使用下方固定颜色
                  </p>
                </div>
                <Switch
                  checked={splash.RAINBOW_MODE}
                  disabled={!splash.enabled}
                  onCheckedChange={(RAINBOW_MODE) => updateSplash({ RAINBOW_MODE })}
                />
              </div>

              <div className="flex items-center justify-between gap-4">
                <div>
                  <Label className="text-sm">简单光照</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    给流体表面加一点明暗层次
                  </p>
                </div>
                <Switch
                  checked={splash.SHADING}
                  disabled={!splash.enabled}
                  onCheckedChange={(SHADING) => updateSplash({ SHADING })}
                />
              </div>

              {!splash.RAINBOW_MODE && (
                <div className="space-y-2">
                  <Label className="text-sm">特效颜色</Label>
                  <div className="flex items-center gap-3">
                    <input
                      type="color"
                      value={splash.COLOR}
                      disabled={!splash.enabled}
                      onChange={(e) => updateSplash({ COLOR: e.target.value })}
                      className="h-10 w-14 cursor-pointer rounded border border-border bg-transparent p-1 disabled:cursor-not-allowed"
                    />
                    <Input
                      value={splash.COLOR}
                      disabled={!splash.enabled}
                      onChange={(e) => {
                        const value = e.target.value.trim();
                        if (/^#[0-9A-Fa-f]{6}$/.test(value)) {
                          updateSplash({ COLOR: value });
                        }
                      }}
                      className="font-mono uppercase max-w-[140px]"
                      maxLength={7}
                    />
                  </div>
                </div>
              )}

              <Separator />

              <div className="space-y-5">
                <SliderField
                  label="颜色消散"
                  description="颜色消散越快，拖尾越短"
                  value={splash.DENSITY_DISSIPATION}
                  min={0.5}
                  max={8}
                  step={0.1}
                  disabled={!splash.enabled}
                  onChange={(DENSITY_DISSIPATION) => updateSplash({ DENSITY_DISSIPATION })}
                  format={(v) => v.toFixed(1)}
                />
                <SliderField
                  label="速度消散"
                  description="速度衰减越快，流动越快停下"
                  value={splash.VELOCITY_DISSIPATION}
                  min={0.5}
                  max={8}
                  step={0.1}
                  disabled={!splash.enabled}
                  onChange={(VELOCITY_DISSIPATION) => updateSplash({ VELOCITY_DISSIPATION })}
                  format={(v) => v.toFixed(1)}
                />
                <SliderField
                  label="漩涡强度"
                  description="数值越大，旋转感越强"
                  value={splash.CURL}
                  min={0}
                  max={30}
                  step={0.5}
                  disabled={!splash.enabled}
                  onChange={(CURL) => updateSplash({ CURL })}
                  format={(v) => v.toFixed(1)}
                />
                <SliderField
                  label="溅射半径"
                  description="鼠标扰动的影响范围"
                  value={splash.SPLAT_RADIUS}
                  min={0.05}
                  max={0.8}
                  step={0.01}
                  disabled={!splash.enabled}
                  onChange={(SPLAT_RADIUS) => updateSplash({ SPLAT_RADIUS })}
                  format={(v) => v.toFixed(2)}
                />
                <SliderField
                  label="溅射力度"
                  description="推动流体的力量"
                  value={splash.SPLAT_FORCE}
                  min={500}
                  max={12000}
                  step={100}
                  disabled={!splash.enabled}
                  onChange={(SPLAT_FORCE) => updateSplash({ SPLAT_FORCE })}
                />
                <SliderField
                  label="颜色刷新速度"
                  description="彩虹模式下换色频率；单色模式影响较小"
                  value={splash.COLOR_UPDATE_SPEED}
                  min={0}
                  max={20}
                  step={1}
                  disabled={!splash.enabled}
                  onChange={(COLOR_UPDATE_SPEED) => updateSplash({ COLOR_UPDATE_SPEED })}
                />
                <SliderField
                  label="压力"
                  description="流体压力求解的基础值"
                  value={splash.PRESSURE}
                  min={0}
                  max={1}
                  step={0.01}
                  disabled={!splash.enabled}
                  onChange={(PRESSURE) => updateSplash({ PRESSURE })}
                  format={(v) => v.toFixed(2)}
                />
                <SliderField
                  label="压力迭代"
                  description="求解精度，越高越稳但更吃性能"
                  value={splash.PRESSURE_ITERATIONS}
                  min={5}
                  max={40}
                  step={1}
                  disabled={!splash.enabled}
                  onChange={(PRESSURE_ITERATIONS) => updateSplash({ PRESSURE_ITERATIONS })}
                />
                <SliderField
                  label="模拟分辨率"
                  description="速度场精度，越高越细腻"
                  value={splash.SIM_RESOLUTION}
                  min={32}
                  max={256}
                  step={16}
                  disabled={!splash.enabled}
                  onChange={(SIM_RESOLUTION) => updateSplash({ SIM_RESOLUTION })}
                />
                <SliderField
                  label="颜色分辨率"
                  description="染料纹理精度，越高越清晰也更耗资源"
                  value={splash.DYE_RESOLUTION}
                  min={256}
                  max={1440}
                  step={64}
                  disabled={!splash.enabled}
                  onChange={(DYE_RESOLUTION) => updateSplash({ DYE_RESOLUTION })}
                />
              </div>

              <Separator />

              <div className="flex flex-wrap gap-2">
                <Button
                  variant="outline"
                  onClick={handleResetSplash}
                  disabled={JSON.stringify(splash) === JSON.stringify(DEFAULT_SPLASH_SETTINGS)}
                >
                  <RotateCcw className="w-4 h-4 mr-2" />
                  恢复默认
                </Button>
              </div>
            </div>
          </CollapsibleCard>
        </div>
      </div>
    </div>
  );
};

export default SettingsPage;
