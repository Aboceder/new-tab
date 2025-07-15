import { useEffect } from 'react';

export function ThemeInitializer() {
  useEffect(() => {
    // 从 localStorage 恢复主题设置
    const savedHue = localStorage.getItem('theme-primary-hue');
    if (savedHue !== null) {
      const hue = parseFloat(savedHue);
      const root = document.documentElement;
      
      // Light mode primary
      if (hue === 0) {
        // 默认黑白主题
        root.style.setProperty('--primary', 'oklch(0.205 0 0)');
        root.style.setProperty('--primary-foreground', 'oklch(0.985 0 0)');
      } else {
        // 彩色主题
        root.style.setProperty('--primary', `oklch(0.5 0.2 ${hue})`);
        root.style.setProperty('--primary-foreground', 'oklch(0.985 0 0)');
      }

      // Update dark mode colors
      const darkPrimary = hue === 0 ? 'oklch(0.922 0 0)' : `oklch(0.7 0.15 ${hue})`;
      const darkPrimaryForeground = hue === 0 ? 'oklch(0.205 0 0)' : 'oklch(0.145 0 0)';
      
      // Apply to dark mode
      const darkModeStyles = document.querySelector('style#theme-colors') || document.createElement('style');
      darkModeStyles.id = 'theme-colors';
      darkModeStyles.textContent = `
        .dark {
          --primary: ${darkPrimary};
          --primary-foreground: ${darkPrimaryForeground};
        }
      `;
      if (!document.querySelector('style#theme-colors')) {
        document.head.appendChild(darkModeStyles);
      }
    }
  }, []);

  return null;
}
