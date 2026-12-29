import { describe, expect, it } from 'vitest';
import { DownloadRepository } from '@src/core/storage/repository';
import { DownloadDatabase } from '@src/core/storage/db';
import type { DownloadItem } from '@src/types/domain';

describe('download storage', () => {
  it('persists downloads and settings in IndexedDB', async () => {
    const repo = new DownloadRepository(new DownloadDatabase(`storage-${crypto.randomUUID()}`));
    const item: DownloadItem = {
      id: 'storage-test',
      url: 'https://example.com/file',
      filename: 'file',
      category: 'other',
      status: 'queued',
      receivedBytes: 0,
      progress: 0,
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };
    await repo.saveDownload(item);
    expect((await repo.getDownload(item.id))?.filename).toBe('file');
    expect((await repo.updateSettings({ maxConcurrentDownloads: 4 })).maxConcurrentDownloads).toBe(
      4,
    );
  });

  it('ignores malformed persisted records and clamps invalid settings', async () => {
    const database = new DownloadDatabase(`invalid-${crypto.randomUUID()}`);
    await database.open();
    await database.downloads.put({ id: 'broken' } as never);
    await database.settings.put({ id: 'settings', maxConcurrentDownloads: 999 } as never);
    const repo = new DownloadRepository(database);
    expect(await repo.listDownloads()).toEqual([]);
    expect((await repo.getSettings()).maxConcurrentDownloads).toBe(10);
  });
});
