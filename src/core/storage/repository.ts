import { DEFAULT_SETTINGS } from '@src/constants';
import type {
  DownloadItem,
  DownloadQueueItem,
  DownloadSettings,
  OriginalMediaItem,
} from '@src/types/domain';
import { db, type DownloadDatabase } from './db';
import { sanitizeDownload, sanitizeQueueItem, sanitizeSettings } from './validation';

export class DownloadRepository {
  constructor(private readonly database: DownloadDatabase = db) {}

  async listDownloads(): Promise<DownloadItem[]> {
    const records = await this.database.downloads.orderBy('updatedAt').reverse().toArray();
    return records.map(sanitizeDownload).filter((item): item is DownloadItem => item !== undefined);
  }

  async getDownload(id: string): Promise<DownloadItem | undefined> {
    return sanitizeDownload(await this.database.downloads.get(id));
  }

  async getByBrowserId(browserDownloadId: number): Promise<DownloadItem | undefined> {
    return sanitizeDownload(
      await this.database.downloads.where('browserDownloadId').equals(browserDownloadId).first(),
    );
  }

  async saveDownload(item: DownloadItem): Promise<void> {
    const valid = sanitizeDownload(item);
    if (!valid) throw new Error('Invalid download record.');
    await this.database.downloads.put(valid);
  }

  async removeDownload(id: string): Promise<void> {
    await this.database.downloads.delete(id);
  }

  async listQueue(): Promise<DownloadQueueItem[]> {
    const records = await this.database.queue.orderBy('createdAt').toArray();
    return records
      .map(sanitizeQueueItem)
      .filter((item): item is DownloadQueueItem => item !== undefined);
  }

  async saveQueueItem(item: DownloadQueueItem): Promise<void> {
    const valid = sanitizeQueueItem(item);
    if (!valid) throw new Error('Invalid queue record.');
    await this.database.queue.put(valid);
  }

  async removeQueueItem(id: string): Promise<void> {
    await this.database.queue.delete(id);
  }

  async getSettings(): Promise<DownloadSettings> {
    const settings = sanitizeSettings(await this.database.settings.get('settings'));
    if (settings) return settings;
    const defaults = { ...DEFAULT_SETTINGS, updatedAt: Date.now() };
    await this.database.settings.put(defaults);
    return defaults;
  }

  async updateSettings(
    patch: Partial<Omit<DownloadSettings, 'id' | 'updatedAt'>>,
  ): Promise<DownloadSettings> {
    const settings = sanitizeSettings({
      ...(await this.getSettings()),
      ...patch,
      id: 'settings' as const,
      updatedAt: Date.now(),
    });
    if (!settings) throw new Error('Invalid settings.');
    await this.database.settings.put(settings);
    return settings;
  }

  async replaceQueuedWithStarted(queuedId: string, item: DownloadItem): Promise<void> {
    const valid = sanitizeDownload(item);
    if (!valid) throw new Error('Invalid started download record.');
    await this.database.transaction(
      'rw',
      this.database.downloads,
      this.database.queue,
      async () => {
        await this.database.downloads.put(valid);
        await this.database.downloads.delete(queuedId);
        await this.database.queue.delete(queuedId);
      },
    );
  }

  async listOriginalMedia(): Promise<OriginalMediaItem[]> {
    return this.database.originalMedia.orderBy('createdAt').reverse().toArray();
  }

  async saveOriginalMedia(item: OriginalMediaItem): Promise<void> {
    if (
      !item.id ||
      !item.filename ||
      !item.mimeType ||
      !Number.isFinite(item.size) ||
      !['images', 'videos', 'audio'].includes(item.category) ||
      !(item.blob instanceof Blob) ||
      item.blob.size !== item.size
    )
      throw new Error('Invalid original media record.');
    await this.database.originalMedia.put(item);
  }

  async removeOriginalMedia(id: string): Promise<void> {
    await this.database.originalMedia.delete(id);
  }
}

export const repository = new DownloadRepository();
