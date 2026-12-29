import { describe, expect, it } from 'vitest';
import {
  mergeDownloadEvent,
  recoverPersistedDownloads,
} from '@src/core/download-engine/reconciliation';
import { DownloadDatabase } from '@src/core/storage/db';
import { DownloadRepository } from '@src/core/storage/repository';
import type { DownloadItem } from '@src/types/domain';

const active: DownloadItem = {
  id: 'browser-4',
  browserDownloadId: 4,
  url: 'https://example.com/a',
  filename: 'a',
  category: 'other',
  status: 'downloading',
  receivedBytes: 10,
  totalBytes: 100,
  progress: 10,
  updatedAt: 1000,
  createdAt: 500,
};

describe('download reconciliation', () => {
  it('keeps terminal records from regressing on a stale event and calculates speed', () => {
    const complete = { ...active, status: 'complete' as const, progress: 100 };
    const stale = { ...active, status: 'downloading' as const, receivedBytes: 5 };
    expect(mergeDownloadEvent(complete, stale, 2000)).toEqual(complete);
    expect(
      mergeDownloadEvent(active, { ...active, receivedBytes: 60, progress: 60 }, 2000)
        .speedBytesPerSecond,
    ).toBe(50);
  });

  it('marks persisted active downloads missing from the browser as interrupted', async () => {
    const repo = new DownloadRepository(new DownloadDatabase(`recovery-${crypto.randomUUID()}`));
    await repo.saveDownload(active);
    await recoverPersistedDownloads(repo, {
      start: () => Promise.reject(new Error('unused')),
      pause: () => Promise.resolve(),
      resume: () => Promise.resolve(),
      cancel: () => Promise.resolve(),
      get: () => Promise.resolve(null),
      list: () => Promise.resolve([]),
    });
    const recovered = await repo.getDownload(active.id);
    expect(recovered?.status).toBe('interrupted');
    expect(recovered?.error?.code).toBe('BROWSER_DOWNLOAD_NOT_FOUND');
  });
});
