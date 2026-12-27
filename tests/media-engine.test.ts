import { describe, expect, it, vi } from 'vitest';
import {
  detectDirectMedia,
  extensionFromUrl,
} from '@src/core/media-engine/detectors/media-source-detector';
import { mediaProviderRegistry } from '@src/core/media-engine/provider-registry';
import { normalizeFilename } from '@src/core/media-engine/metadata/filename';
import { MediaDownloadService } from '@src/core/media-engine/media-download-service';
import { DownloadDatabase } from '@src/core/storage/db';
import { DownloadRepository } from '@src/core/storage/repository';
import type { QueueManager } from '@src/core/queue/queue-manager';

describe('media engine', () => {
  it('detects supported extensions and MIME types without treating pages as media', () => {
    expect(extensionFromUrl(new URL('https://cdn.example.test/clip.MP4?token=1'))).toBe('mp4');
    expect(
      detectDirectMedia({ url: 'https://cdn.example.test/stream', contentType: 'video/mp4' })
        ?.format.extension,
    ).toBe('mp4');
    expect(detectDirectMedia({ url: 'https://example.test/watch?id=1' })).toBeUndefined();
  });

  it('rejects unsafe protocols and unsupported formats', () => {
    expect(() => mediaProviderRegistry.detect({ url: 'javascript:alert(1)' })).toThrow();
    expect(mediaProviderRegistry.detect({ url: 'https://example.test/archive.zip' }).status).toBe(
      'unsupported',
    );
    expect(() => mediaProviderRegistry.detect({ url: 'data:video/mp4;base64,abc' })).toThrow();
  });

  it('normalizes filenames without allowing paths or control characters', () => {
    expect(normalizeFilename('../folder/  original\u0000.mp4 ')).toBe('original_.mp4');
    expect(normalizeFilename(undefined, 'fallback.mp4')).toBe('fallback.mp4');
  });

  it('provides platform instructions without extracting protected URLs', () => {
    const detection = mediaProviderRegistry.detect({ url: 'https://www.youtube.com/watch?v=abc' });
    expect(detection.status).toBe('platform-instructions');
    expect(detection.providerId).toBe('platform-youtube');
    expect(detection.media).toBeUndefined();
  });

  it('persists creator-owned local originals separately from downloads', async () => {
    const repository = new DownloadRepository(new DownloadDatabase(`media-${crypto.randomUUID()}`));
    const service = new MediaDownloadService(undefined, repository);
    const file = new File(['original'], 'creator-original.mp4', {
      type: 'video/mp4',
      lastModified: 123,
    });
    const original = await service.importOriginal(file);
    expect(original.filename).toBe('creator-original.mp4');
    expect(original.size).toBe(file.size);
    expect((await service.listOriginals()).map((item) => item.id)).toContain(original.id);
  });

  it('passes detected media metadata into the existing queue', async () => {
    const enqueue = vi.fn(() => Promise.resolve(undefined));
    const service = new MediaDownloadService({ enqueue } as unknown as QueueManager);
    await service.enqueue({
      url: 'https://cdn.example.test/audio.mp3',
      authorization: 'user-authorized',
    });
    expect(enqueue).toHaveBeenCalledWith(
      'https://cdn.example.test/audio.mp3',
      'audio.mp3',
      expect.objectContaining({ kind: 'audio', format: 'mp3', providerId: 'direct-media' }),
    );
  });
});
