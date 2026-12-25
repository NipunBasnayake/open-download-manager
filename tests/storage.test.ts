import { describe, expect, it } from 'vitest';
import { DownloadRepository } from '@src/core/storage/repository';
import type { DownloadItem } from '@src/types/domain';

describe('download storage', () => {
  it('persists downloads and settings in IndexedDB', async () => {
    const repo = new DownloadRepository();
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
});
