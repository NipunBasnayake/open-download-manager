import type { DownloadSettings } from '@src/types/domain';

export const DEFAULT_SETTINGS: DownloadSettings = {
  id: 'settings',
  maxConcurrentDownloads: 3,
  defaultDownloadBehavior: 'automatic',
  notificationsEnabled: true,
  theme: 'system',
  updatedAt: Date.now(),
};

export const APP_NAME = 'Open Download Manager';
