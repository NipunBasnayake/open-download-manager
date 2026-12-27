import type { DownloadItem } from '@src/types/domain';
import type { DownloadRepository } from '@src/core/storage/repository';
import type { DownloadEngine } from './types';

export function mergeDownloadEvent(
  existing: DownloadItem | undefined,
  normalized: DownloadItem,
  now = Date.now(),
): DownloadItem {
  if (!existing) return normalized;
  const speedBytesPerSecond =
    normalized.receivedBytes > existing.receivedBytes
      ? ((normalized.receivedBytes - existing.receivedBytes) /
          Math.max(1, now - existing.updatedAt)) *
        1000
      : undefined;
  const candidate = {
    ...existing,
    ...normalized,
    id: existing.id,
    createdAt: existing.createdAt,
    updatedAt: now,
    ...(existing.media && !normalized.media ? { media: existing.media } : {}),
    ...(speedBytesPerSecond !== undefined ? { speedBytesPerSecond } : {}),
  };
  return ['complete', 'cancelled'].includes(existing.status) && candidate.status !== existing.status
    ? existing
    : candidate;
}

export async function recoverPersistedDownloads(
  repository: DownloadRepository,
  engine: DownloadEngine,
): Promise<void> {
  const persisted = await repository.listDownloads();
  for (const item of persisted) {
    if (!['starting', 'downloading', 'paused'].includes(item.status)) continue;
    const actual = await engine.get(item.id);
    if (actual) {
      await repository.saveDownload({
        ...actual,
        id: item.id,
        createdAt: item.createdAt,
        ...(item.media && !actual.media ? { media: item.media } : {}),
      });
    } else {
      await repository.saveDownload({
        ...item,
        status: 'interrupted',
        error: {
          code: 'BROWSER_DOWNLOAD_NOT_FOUND',
          message: 'The browser no longer reports this active download.',
          occurredAt: Date.now(),
          retryable: true,
        },
        updatedAt: Date.now(),
      });
    }
  }
}
