import { useEffect } from 'react';
import { applyPrimaryColor, applyThemeMode, getPrimaryColor, getThemeMode } from '@/lib/theme';

export function ThemeInitializer() {
  useEffect(() => {
    // 恢复明暗模式
    applyThemeMode(getThemeMode());

    // 恢复主题色
    const savedColor = getPrimaryColor();
    if (savedColor) {
      applyPrimaryColor(savedColor);
    }

    // 跟随系统模式时，监听系统主题变化
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    const onSystemThemeChange = () => {
      if (getThemeMode() === 'system') {
        applyThemeMode('system');
      }
    };
    media.addEventListener('change', onSystemThemeChange);
    return () => media.removeEventListener('change', onSystemThemeChange);
  }, []);

  return null;
}
