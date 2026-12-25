import { describe, expect, it, vi } from 'vitest';
import { QueueManager } from '@src/core/queue/queue-manager';
import { DownloadRepository } from '@src/core/storage/repository';
import { DownloadDatabase } from '@src/core/storage/db';
import type { DownloadResult } from '@src/types/domain';

describe('queue concurrency', () => {
  it('does not start more downloads than the configured limit', async () => {
    const repo = new DownloadRepository(new DownloadDatabase(`queue-${crypto.randomUUID()}`));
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

  it('does not duplicate scheduling when process is called while a start is pending', async () => {
    const repo = new DownloadRepository(new DownloadDatabase(`race-${crypto.randomUUID()}`));
    let releaseStart: (() => void) | undefined;
    const startGate = new Promise<void>((resolve) => {
      releaseStart = resolve;
    });
    const engine = {
      start: vi.fn(async (options: { url: string }): Promise<DownloadResult> => {
        await startGate;
        return {
          browserDownloadId: 11,
          item: {
            id: 'browser-11',
            browserDownloadId: 11,
            url: options.url,
            filename: 'file',
            category: 'other',
            status: 'starting',
            receivedBytes: 0,
            progress: 0,
            createdAt: Date.now(),
            updatedAt: Date.now(),
          },
        };
      }),
      pause: vi.fn(),
      resume: vi.fn(),
      cancel: vi.fn(),
      get: vi.fn(),
      list: vi.fn(),
    };
    await repo.updateSettings({ maxConcurrentDownloads: 1 });
    const queue = new QueueManager(repo, engine);
    await repo.saveDownload({
      id: 'queued-one',
      url: 'https://example.com/1',
      filename: 'one',
      category: 'other',
      status: 'queued',
      receivedBytes: 0,
      progress: 0,
      createdAt: 1,
      updatedAt: 1,
    });
    await repo.saveQueueItem({
      id: 'queued-one',
      url: 'https://example.com/1',
      filename: 'one',
      createdAt: 1,
      attempts: 0,
    });
    const first = queue.process();
    const second = queue.process();
    releaseStart?.();
    await Promise.all([first, second]);
    expect(engine.start).toHaveBeenCalledTimes(1);
  });
});
