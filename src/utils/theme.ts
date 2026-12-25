import type { DownloadSettings } from '@src/types/domain';

export function applyTheme(theme: DownloadSettings['theme']): void {
  const isDark =
    theme === 'dark' ||
    (theme === 'system' && window.matchMedia('(prefers-color-scheme: dark)').matches);
  document.documentElement.classList.toggle('dark', isDark);
}
