import { DEFAULT_SETTINGS } from '@src/constants';
import { db } from './db';
import type { DownloadItem, DownloadQueueItem, DownloadSettings } from '@src/types/domain';

export class DownloadRepository {
  async listDownloads(): Promise<DownloadItem[]> {
    return db.downloads.orderBy('updatedAt').reverse().toArray();
  }

  async getDownload(id: string): Promise<DownloadItem | undefined> {
    return db.downloads.get(id);
  }

  async getByBrowserId(browserDownloadId: number): Promise<DownloadItem | undefined> {
    return db.downloads.where('browserDownloadId').equals(browserDownloadId).first();
  }

  async saveDownload(item: DownloadItem): Promise<void> {
    await db.downloads.put(item);
  }

  async removeDownload(id: string): Promise<void> {
    await db.downloads.delete(id);
  }

  async listQueue(): Promise<DownloadQueueItem[]> {
    return db.queue.orderBy('createdAt').toArray();
  }

  async saveQueueItem(item: DownloadQueueItem): Promise<void> {
    await db.queue.put(item);
  }

  async removeQueueItem(id: string): Promise<void> {
    await db.queue.delete(id);
  }

  async getSettings(): Promise<DownloadSettings> {
    const settings = await db.settings.get('settings');
    if (settings) return settings;
    const defaults = { ...DEFAULT_SETTINGS, updatedAt: Date.now() };
    await db.settings.put(defaults);
    return defaults;
  }

  async updateSettings(
    patch: Partial<Omit<DownloadSettings, 'id' | 'updatedAt'>>,
  ): Promise<DownloadSettings> {
    const settings = {
      ...(await this.getSettings()),
      ...patch,
      id: 'settings' as const,
      updatedAt: Date.now(),
    };
    await db.settings.put(settings);
    return settings;
  }
}

export const repository = new DownloadRepository();
