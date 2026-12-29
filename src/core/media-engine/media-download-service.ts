import { categorizeDownload } from '@src/utils/categorize';
import type { QueueManager } from '@src/core/queue/queue-manager';
import { DownloadRepository } from '@src/core/storage/repository';
import type { OriginalMediaItem } from '@src/types/domain';
import { isAuthorizationClaim } from './authorization/authorization';
import { mediaProviderRegistry } from './provider-registry';
import type { MediaProviderRegistry } from './provider-registry';
import { normalizeFilename } from './metadata/filename';
import type { MediaDetection, MediaSourceInput } from './types';

export class MediaDownloadService {
  constructor(
    private readonly queue?: QueueManager,
    private readonly repository: DownloadRepository = new DownloadRepository(),
    private readonly registry: MediaProviderRegistry = mediaProviderRegistry,
  ) {}

  inspect(input: MediaSourceInput): MediaDetection {
    if (input.authorization !== undefined && !isAuthorizationClaim(input.authorization))
      throw new Error('Unsupported authorization value.');
    return this.registry.detect(input);
  }

  async enqueue(input: MediaSourceInput, filename?: string) {
    if (!this.queue) throw new Error('A queue is required to start a media download.');
    const detection = this.inspect(input);
    if (detection.status !== 'supported' || !detection.media || !detection.filename)
      throw new Error(detection.instructions ?? detection.message);
    return this.queue.enqueue(
      input.url,
      normalizeFilename(filename ?? detection.filename),
      detection.media,
    );
  }

  async importOriginal(file: File): Promise<OriginalMediaItem> {
    if (!(file instanceof Blob) || !file.name) throw new Error('Select a local media file.');
    const category = categorizeDownload(file.name, file.type);
    if (!['images', 'videos', 'audio'].includes(category))
      throw new Error('Only supported video, audio, and image files can be imported as originals.');
    const now = Date.now();
    const item: OriginalMediaItem = {
      id: `original-${crypto.randomUUID()}`,
      filename: normalizeFilename(file.name),
      mimeType: file.type || 'application/octet-stream',
      category: category as OriginalMediaItem['category'],
      size: file.size,
      createdAt: now,
      ...(file.lastModified ? { lastModified: file.lastModified } : {}),
      blob: file,
    };
    await this.repository.saveOriginalMedia(item);
    return item;
  }

  listOriginals(): Promise<OriginalMediaItem[]> {
    return this.repository.listOriginalMedia();
  }
}

export { type MediaDetection, type MediaSourceInput } from './types';
