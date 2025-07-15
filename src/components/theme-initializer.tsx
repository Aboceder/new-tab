import { useEffect } from 'react';

export function ThemeInitializer() {
  useEffect(() => {
    // 从 localStorage 恢复主题设置
    const savedColor = localStorage.getItem('theme-primary-hue');
    if (savedColor !== null) {
      const root = document.documentElement;
      
      // 应用保存的颜色
      root.style.setProperty('--primary', savedColor);
      root.style.setProperty('--primary-foreground', '#ffffff');

      // 更新 dark 模式颜色
      const darkModeStyles = document.querySelector('style#theme-colors') || document.createElement('style');
      darkModeStyles.id = 'theme-colors';
      darkModeStyles.textContent = `
        .dark {
          --primary: ${savedColor};
          --primary-foreground: #000000;
        }
      `;
      if (!document.querySelector('style#theme-colors')) {
        document.head.appendChild(darkModeStyles);
      }
    }
  }, []);

  return null;
}
