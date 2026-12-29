import type { DownloadSettings } from '@src/types/domain';

export const DEFAULT_SETTINGS: DownloadSettings = {
  id: 'settings',
  maxConcurrentDownloads: 3,
  defaultDownloadBehavior: 'automatic',
  notificationsEnabled: true,
  theme: 'classic',
  updatedAt: Date.now(),
};

export const APP_NAME = 'Open Download Manager';
export const BRAND_LOGO_PATH = '/icons/Open Download Manager Logo.png';
