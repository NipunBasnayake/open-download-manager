import type { DownloadItem, DownloadOptions, DownloadSettings } from './domain';

export type Message =
  | { type: 'downloads:updated' }
  | { type: 'downloads:list' }
  | { type: 'downloads:start'; options: DownloadOptions }
  | { type: 'downloads:pause'; id: string }
  | { type: 'downloads:resume'; id: string }
  | { type: 'downloads:cancel'; id: string }
  | { type: 'downloads:retry'; id: string }
  | { type: 'downloads:delete'; id: string }
  | { type: 'downloads:delete-completed' }
  | { type: 'downloads:open'; id: string }
  | { type: 'downloads:show'; id: string }
  | { type: 'settings:get' }
  | { type: 'settings:update'; settings: Partial<Omit<DownloadSettings, 'id' | 'updatedAt'>> }
  | { type: 'permissions:notifications' };

export type MessageResponse =
  | { ok: true; downloads: DownloadItem[] }
  | { ok: true; item: DownloadItem }
  | { ok: true; settings: DownloadSettings }
  | { ok: true; granted: boolean }
  | { ok: true }
  | { ok: false; error: string };
