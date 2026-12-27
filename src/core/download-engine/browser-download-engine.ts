import { categorizeDownload } from '@src/utils/categorize';
import { validateDownloadUrl } from '@src/utils/url';
import type { DownloadItem, DownloadOptions, DownloadResult } from '@src/types/domain';
import type { DownloadEngine } from './types';

export interface BrowserDownloadRecord {
  id: number;
  url: string;
  filename?: string;
  mime?: string;
  state: 'in_progress' | 'complete' | 'interrupted';
  totalBytes?: number;
  bytesReceived?: number;
  paused?: boolean;
  error?: string;
  startTime?: string;
  endTime?: string;
}

export interface BrowserDownloadsApi {
  download(options: { url: string; filename?: string; saveAs?: boolean }): Promise<number>;
  pause(id: number): Promise<void>;
  resume(id: number): Promise<void>;
  cancel(id: number): Promise<void>;
  search(query: { id?: number }): Promise<BrowserDownloadRecord[]>;
}

export class BrowserDownloadEngine implements DownloadEngine {
  constructor(private readonly downloads: BrowserDownloadsApi) {}

  async start(options: DownloadOptions): Promise<DownloadResult> {
    const url = validateDownloadUrl(options.url).toString();
    const browserDownloadId = await this.downloads.download({
      url,
      filename: options.filename,
      saveAs: options.saveAs,
    });
    const now = Date.now();
    const filename = options.filename ?? url.split('/').pop() ?? 'download';
    const item: DownloadItem = {
      id: `browser-${browserDownloadId}`,
      browserDownloadId,
      url,
      filename,
      category: categorizeDownload(filename),
      status: 'starting',
      receivedBytes: 0,
      progress: 0,
      createdAt: now,
      updatedAt: now,
      ...(options.media ? { media: options.media } : {}),
    };
    return { browserDownloadId, item };
  }

  private async getBrowserItem(id: string): Promise<BrowserDownloadRecord> {
    const browserId = Number(id.replace('browser-', ''));
    if (!Number.isInteger(browserId)) throw new Error('Invalid browser download identifier.');
    const result = await this.downloads.search({ id: browserId });
    const item = result[0];
    if (!item) throw new Error('Download no longer exists in the browser.');
    return item;
  }

  async pause(id: string): Promise<void> {
    await this.downloads.pause((await this.getBrowserItem(id)).id);
  }

  async resume(id: string): Promise<void> {
    await this.downloads.resume((await this.getBrowserItem(id)).id);
  }

  async cancel(id: string): Promise<void> {
    await this.downloads.cancel((await this.getBrowserItem(id)).id);
  }

  async get(id: string): Promise<DownloadItem | null> {
    const record = await this.getBrowserItem(id).catch(() => undefined);
    if (!record) return null;
    return this.normalize(record);
  }

  list(): Promise<DownloadItem[]> {
    return this.downloads
      .search({})
      .then((records) => records.map((record) => this.normalize(record)));
  }

  normalize(record: BrowserDownloadRecord): DownloadItem {
    const now = Date.now();
    const totalBytes = record.totalBytes && record.totalBytes >= 0 ? record.totalBytes : undefined;
    const receivedBytes =
      record.bytesReceived && record.bytesReceived >= 0 ? record.bytesReceived : 0;
    const filename = record.filename?.split(/[\\/]/).pop() ?? 'download';
    const status = record.paused
      ? 'paused'
      : record.state === 'complete'
        ? 'complete'
        : record.state === 'interrupted'
          ? isCancellationError(record.error)
            ? 'cancelled'
            : 'interrupted'
          : 'downloading';
    return {
      id: `browser-${record.id}`,
      browserDownloadId: record.id,
      url: record.url,
      filename,
      mimeType: record.mime,
      category: categorizeDownload(filename, record.mime),
      status,
      totalBytes,
      receivedBytes,
      progress:
        totalBytes && totalBytes > 0
          ? Math.min(100, (receivedBytes / totalBytes) * 100)
          : status === 'complete'
            ? 100
            : 0,
      createdAt: record.startTime ? Date.parse(record.startTime) || now : now,
      updatedAt: now,
      ...(record.endTime ? { completedAt: Date.parse(record.endTime) || now } : {}),
      ...(record.error
        ? {
            error: {
              code: record.error,
              message: formatBrowserError(record.error),
              occurredAt: now,
              retryable: true,
            },
          }
        : {}),
    };
  }
}

function isCancellationError(error?: string): boolean {
  return error !== undefined && /user[_ -]?cancell?ed/i.test(error);
}

function formatBrowserError(error: string): string {
  return error
    .replaceAll('_', ' ')
    .toLowerCase()
    .replace(/(^|\s)\S/g, (letter) => letter.toUpperCase());
}
