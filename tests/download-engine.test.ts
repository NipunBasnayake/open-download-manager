import { describe, expect, it, vi } from 'vitest';
import {
  BrowserDownloadEngine,
  type BrowserDownloadsApi,
} from '@src/core/download-engine/browser-download-engine';

function api(
  records: BrowserDownloadsApi['search'] extends (query: { id?: number }) => Promise<infer T>
    ? T
    : never,
): BrowserDownloadsApi {
  return {
    download: vi.fn(() => Promise.resolve(7)),
    pause: vi.fn(() => Promise.resolve()),
    resume: vi.fn(() => Promise.resolve()),
    cancel: vi.fn(() => Promise.resolve()),
    search: vi.fn(() => Promise.resolve(records)),
  };
}

describe('browser download engine', () => {
  it('normalizes completion, missing size, and cancellation without simulating progress', () => {
    const engine = new BrowserDownloadEngine(
      api([
        {
          id: 7,
          url: 'https://example.com/report.pdf',
          filename: '/downloads/report.pdf',
          state: 'complete',
          bytesReceived: 42,
        },
      ]),
    );
    const complete = engine.normalize({
      id: 7,
      url: 'https://example.com/report.pdf',
      filename: '/downloads/report.pdf',
      state: 'complete',
      bytesReceived: 42,
    });
    const cancelled = engine.normalize({
      id: 8,
      url: 'https://example.com/cancel',
      state: 'interrupted',
      error: 'USER_CANCELED',
    });
    expect(complete.status).toBe('complete');
    expect(complete.progress).toBe(100);
    expect(complete.totalBytes).toBeUndefined();
    expect(cancelled.status).toBe('cancelled');
  });

  it('lists browser records through the real adapter', async () => {
    const engine = new BrowserDownloadEngine(
      api([
        {
          id: 1,
          url: 'https://example.com/a.zip',
          state: 'in_progress',
          totalBytes: 100,
          bytesReceived: 25,
        },
      ]),
    );
    const items = await engine.list();
    expect(items[0]?.progress).toBe(25);
  });
});
