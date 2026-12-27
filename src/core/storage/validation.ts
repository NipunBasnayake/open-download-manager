import type {
  DownloadCategory,
  DownloadItem,
  DownloadQueueItem,
  DownloadSettings,
  DownloadStatus,
  MediaDownloadInfo,
} from '@src/types/domain';

const statuses: DownloadStatus[] = [
  'queued',
  'starting',
  'downloading',
  'paused',
  'complete',
  'interrupted',
  'failed',
  'cancelled',
];
const categories: DownloadCategory[] = [
  'documents',
  'images',
  'videos',
  'audio',
  'archives',
  'software',
  'other',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function finiteNumber(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function optionalNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function optionalString(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

function sanitizeMedia(value: unknown): MediaDownloadInfo | undefined {
  if (!isRecord(value)) return undefined;
  const kinds = ['video', 'audio', 'image'] as const;
  const sources = ['direct', 'html5-media', 'authorized-original'] as const;
  if (
    !kinds.includes(value.kind as (typeof kinds)[number]) ||
    typeof value.format !== 'string' ||
    typeof value.providerId !== 'string' ||
    !sources.includes(value.sourceKind as (typeof sources)[number])
  )
    return undefined;
  const mimeType = optionalString(value.mimeType);
  const size = optionalNumber(value.size);
  return {
    kind: value.kind as MediaDownloadInfo['kind'],
    format: value.format,
    providerId: value.providerId,
    sourceKind: value.sourceKind as MediaDownloadInfo['sourceKind'],
    authorized: value.authorized === true,
    ...(mimeType ? { mimeType } : {}),
    ...(size !== undefined ? { size } : {}),
  };
}

export function sanitizeDownload(value: unknown): DownloadItem | undefined {
  if (
    !isRecord(value) ||
    typeof value.id !== 'string' ||
    typeof value.url !== 'string' ||
    typeof value.filename !== 'string'
  )
    return undefined;
  if (
    !statuses.includes(value.status as DownloadStatus) ||
    !categories.includes(value.category as DownloadCategory)
  )
    return undefined;
  const error =
    isRecord(value.error) &&
    typeof value.error.code === 'string' &&
    typeof value.error.message === 'string'
      ? {
          code: value.error.code,
          message: value.error.message,
          occurredAt: finiteNumber(value.error.occurredAt, Date.now()),
          retryable: value.error.retryable === true,
        }
      : undefined;
  const media = sanitizeMedia(value.media);
  return {
    id: value.id,
    browserDownloadId: optionalNumber(value.browserDownloadId),
    url: value.url,
    filename: value.filename,
    mimeType: optionalString(value.mimeType),
    category: value.category as DownloadCategory,
    status: value.status as DownloadStatus,
    totalBytes: optionalNumber(value.totalBytes),
    receivedBytes: Math.max(0, finiteNumber(value.receivedBytes)),
    progress: Math.max(0, Math.min(100, finiteNumber(value.progress))),
    speedBytesPerSecond: optionalNumber(value.speedBytesPerSecond),
    startedAt: optionalNumber(value.startedAt),
    completedAt: optionalNumber(value.completedAt),
    createdAt: finiteNumber(value.createdAt, Date.now()),
    updatedAt: finiteNumber(value.updatedAt, Date.now()),
    ...(error ? { error } : {}),
    ...(media ? { media } : {}),
  };
}

export function sanitizeQueueItem(value: unknown): DownloadQueueItem | undefined {
  if (!isRecord(value) || typeof value.id !== 'string' || typeof value.url !== 'string')
    return undefined;
  const media = sanitizeMedia(value.media);
  return {
    id: value.id,
    url: value.url,
    filename: optionalString(value.filename),
    createdAt: finiteNumber(value.createdAt, Date.now()),
    attempts: Math.max(0, Math.floor(finiteNumber(value.attempts))),
    nextAttemptAt: optionalNumber(value.nextAttemptAt),
    ...(media ? { media } : {}),
  };
}

export function sanitizeSettings(value: unknown): DownloadSettings | undefined {
  if (!isRecord(value) || value.id !== 'settings') return undefined;
  const maxConcurrentDownloads = finiteNumber(value.maxConcurrentDownloads, 3);
  return {
    id: 'settings',
    maxConcurrentDownloads: Math.max(1, Math.min(10, Math.floor(maxConcurrentDownloads))),
    defaultDownloadBehavior: value.defaultDownloadBehavior === 'ask' ? 'ask' : 'automatic',
    notificationsEnabled: value.notificationsEnabled !== false,
    theme: value.theme === 'light' || value.theme === 'dark' ? value.theme : 'system',
    updatedAt: finiteNumber(value.updatedAt, Date.now()),
  };
}
