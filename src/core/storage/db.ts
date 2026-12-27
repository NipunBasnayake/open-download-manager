import Dexie, { type Table } from 'dexie';
import type {
  DownloadItem,
  DownloadQueueItem,
  DownloadSettings,
  OriginalMediaItem,
} from '@src/types/domain';

export class DownloadDatabase extends Dexie {
  downloads!: Table<DownloadItem, string>;
  queue!: Table<DownloadQueueItem, string>;
  settings!: Table<DownloadSettings, string>;
  originalMedia!: Table<OriginalMediaItem, string>;

  constructor(name = 'open-download-manager') {
    super(name);
    this.version(1).stores({
      downloads: 'id, browserDownloadId, status, category, createdAt, updatedAt',
      queue: 'id, createdAt, nextAttemptAt',
      settings: 'id',
    });
    this.version(2).stores({
      downloads: 'id, browserDownloadId, status, category, createdAt, updatedAt',
      queue: 'id, createdAt, nextAttemptAt',
      settings: 'id',
    });
    this.version(3).stores({
      downloads: 'id, browserDownloadId, status, category, createdAt, updatedAt',
      queue: 'id, createdAt, nextAttemptAt',
      settings: 'id',
      originalMedia: 'id, category, createdAt, filename',
    });
  }
}

export const db = new DownloadDatabase();
