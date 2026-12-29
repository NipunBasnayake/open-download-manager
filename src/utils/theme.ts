import type { DownloadSettings } from '@src/types/domain';

let systemMediaQuery: MediaQueryList | undefined;
let systemThemeListener: ((event: MediaQueryListEvent) => void) | undefined;

export function resolveTheme(theme: DownloadSettings['theme']): 'classic' | 'light' | 'dark' {
  if (theme === 'classic' || theme === 'light' || theme === 'dark') return theme;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

export function applyTheme(theme: DownloadSettings['theme']): void {
  const root = document.documentElement;
  const resolved = resolveTheme(theme);
  root.dataset.theme = resolved;
  root.classList.toggle('dark', resolved === 'dark');
  root.classList.toggle('classic', resolved === 'classic');

  if (systemMediaQuery && systemThemeListener) {
    systemMediaQuery.removeEventListener('change', systemThemeListener);
  }
  systemMediaQuery = undefined;
  systemThemeListener = undefined;
  if (theme === 'system') {
    systemMediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
    systemThemeListener = () => applyTheme('system');
    systemMediaQuery.addEventListener('change', systemThemeListener);
  }
}
