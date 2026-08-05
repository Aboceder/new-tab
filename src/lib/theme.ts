export type ThemeMode = 'light' | 'dark' | 'system';

const MODE_KEY = 'theme-mode';
const COLOR_KEY = 'theme-primary-hue';

export function getThemeMode(): ThemeMode {
  const saved = localStorage.getItem(MODE_KEY);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

export function applyThemeMode(mode: ThemeMode) {
  localStorage.setItem(MODE_KEY, mode);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle(
    'dark',
    mode === 'dark' || (mode === 'system' && prefersDark)
  );
}

export function applyPrimaryColor(color: string) {
  const root = document.documentElement;

  root.style.setProperty('--primary', color);
  root.style.setProperty('--primary-foreground', '#ffffff');

  // 更新 dark 模式颜色
  const darkModeStyles = document.querySelector('style#theme-colors') || document.createElement('style');
  darkModeStyles.id = 'theme-colors';
  darkModeStyles.textContent = `
    .dark {
      --primary: ${color};
      --primary-foreground: #000000;
    }
  `;
  if (!document.querySelector('style#theme-colors')) {
    document.head.appendChild(darkModeStyles);
  }

  localStorage.setItem(COLOR_KEY, color);
}
