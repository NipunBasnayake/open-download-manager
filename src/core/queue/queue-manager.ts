import { categorizeDownload } from '@src/utils/categorize';
import { validateDownloadUrl } from '@src/utils/url';
import { transitionDownload } from '@src/utils/download-state';
import type { DownloadEngine } from '@src/core/download-engine/types';
import type {
  DownloadItem,
  DownloadQueueItem,
  DownloadSettings,
  MediaDownloadInfo,
} from '@src/types/domain';
import type { DownloadRepository } from '@src/core/storage/repository';

export class QueueManager {
  private processing = false;
  private processAgain = false;

  constructor(
    private readonly repo: DownloadRepository,
    private readonly engine: DownloadEngine,
  ) {}

  async enqueue(url: string, filename?: string, media?: MediaDownloadInfo): Promise<DownloadItem> {
    const validatedUrl = validateDownloadUrl(url).toString();
    const now = Date.now();
    const item: DownloadItem = {
      id: `queued-${crypto.randomUUID()}`,
      url: validatedUrl,
      filename: filename ?? validatedUrl.split('/').pop() ?? 'download',
      category: categorizeDownload(filename ?? validatedUrl),
      status: 'queued',
      receivedBytes: 0,
      progress: 0,
      createdAt: now,
      updatedAt: now,
      ...(media ? { media } : {}),
    };
    const queueItem: DownloadQueueItem = {
      id: item.id,
      url: item.url,
      filename,
      createdAt: now,
      attempts: 0,
      ...(media ? { media } : {}),
    };
    await this.repo.saveDownload(item);
    await this.repo.saveQueueItem(queueItem);
    await this.process();
    return (await this.repo.getDownload(item.id)) ?? item;
  }

  async process(): Promise<void> {
    if (this.processing) {
      this.processAgain = true;
      return;
    }
    this.processing = true;
    try {
      do {
        this.processAgain = false;
        const settings = await this.repo.getSettings();
        const active = (await this.repo.listDownloads()).filter((item) =>
          ['starting', 'downloading'].includes(item.status),
        ).length;
        const slots = Math.max(0, settings.maxConcurrentDownloads - active);
        const queued = (await this.repo.listQueue()).slice(0, slots);
        await Promise.all(queued.map((queueItem) => this.startQueued(queueItem, settings)));
      } while (this.processAgain);
    } finally {
      this.processing = false;
    }
  }

  private async startQueued(
    queueItem: DownloadQueueItem,
    settings: DownloadSettings,
  ): Promise<void> {
    const item = await this.repo.getDownload(queueItem.id);
    if (!item || item.status !== 'queued') {
      await this.repo.removeQueueItem(queueItem.id);
      return;
    }
    await this.repo.saveQueueItem({ ...queueItem, attempts: queueItem.attempts + 1 });
    try {
      await this.repo.saveDownload(transitionDownload(item, 'starting'));
      const result = await this.engine.start({
        url: queueItem.url,
        filename: queueItem.filename,
        media: queueItem.media,
        saveAs: settings.defaultDownloadBehavior === 'ask',
      });
      await this.repo.replaceQueuedWithStarted(item.id, result.item);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'The download could not be started.';
      await this.repo.saveDownload({
        ...item,
        status: 'failed',
        error: { code: 'START_FAILED', message, occurredAt: Date.now(), retryable: true },
        updatedAt: Date.now(),
      });
      await this.repo.removeQueueItem(queueItem.id);
    }
  }

  async onFinished(settings?: DownloadSettings): Promise<void> {
    void settings;
    await this.process();
  }
}
