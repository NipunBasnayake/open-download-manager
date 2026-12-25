import { describe, expect, it, vi } from 'vitest';
import { QueueManager } from '@src/core/queue/queue-manager';
import { DownloadRepository } from '@src/core/storage/repository';
import type { DownloadResult } from '@src/types/domain';

describe('queue concurrency', () => {
  it('does not start more downloads than the configured limit', async () => {
    const repo = new DownloadRepository();
    const started: string[] = [];
    const engine = {
      start: vi.fn((options: { url: string }): Promise<DownloadResult> => {
        started.push(options.url);
        return Promise.resolve({
          browserDownloadId: started.length,
          item: {
            id: `browser-${started.length}`,
            browserDownloadId: started.length,
            url: options.url,
            filename: 'file',
            category: 'other',
            status: 'starting',
            receivedBytes: 0,
            progress: 0,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        });
      }),
      pause: vi.fn(),
      resume: vi.fn(),
      cancel: vi.fn(),
      get: vi.fn(),
      list: vi.fn(),
    };
    await repo.updateSettings({ maxConcurrentDownloads: 2 });
    const queue = new QueueManager(repo, engine);
    await Promise.all([
      queue.enqueue('https://example.com/1'),
      queue.enqueue('https://example.com/2'),
      queue.enqueue('https://example.com/3'),
    ]);
    expect(started.length).toBeLessThanOrEqual(2);
  });
});
