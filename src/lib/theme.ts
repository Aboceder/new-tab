import { STORAGE_KEYS } from '@/lib/storage';

export type ThemeMode = 'light' | 'dark' | 'system';

export function getThemeMode(): ThemeMode {
  const saved = localStorage.getItem(STORAGE_KEYS.themeMode);
  return saved === 'light' || saved === 'dark' ? saved : 'system';
}

export function applyThemeMode(mode: ThemeMode) {
  localStorage.setItem(STORAGE_KEYS.themeMode, mode);
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.classList.toggle(
    'dark',
    mode === 'dark' || (mode === 'system' && prefersDark)
  );
}

export function getPrimaryColor(): string {
  return localStorage.getItem(STORAGE_KEYS.themePrimaryColor) ?? '';
}

export function applyPrimaryColor(color: string) {
  const root = document.documentElement;

  root.style.setProperty('--primary', color);
  root.style.setProperty('--primary-foreground', '#ffffff');

  // 更新 dark 模式颜色
  let darkModeStyles = document.querySelector<HTMLStyleElement>('style#theme-colors');
  if (!darkModeStyles) {
    darkModeStyles = document.createElement('style');
    darkModeStyles.id = 'theme-colors';
    document.head.appendChild(darkModeStyles);
  }
  darkModeStyles.textContent = `
    .dark {
      --primary: ${color};
      --primary-foreground: #000000;
    }
  `;

  localStorage.setItem(STORAGE_KEYS.themePrimaryColor, color);
}
