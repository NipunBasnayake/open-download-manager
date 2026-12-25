import type { DownloadError, DownloadItem, DownloadStatus } from '@src/types/domain';

const transitions: Record<DownloadStatus, DownloadStatus[]> = {
  queued: ['starting', 'cancelled'],
  starting: ['downloading', 'complete', 'interrupted', 'failed', 'cancelled'],
  downloading: ['paused', 'complete', 'interrupted', 'failed', 'cancelled'],
  paused: ['downloading', 'cancelled', 'interrupted'],
  complete: [],
  interrupted: ['queued', 'starting', 'cancelled'],
  failed: ['queued', 'starting', 'cancelled'],
  cancelled: ['queued'],
};

export function canTransition(from: DownloadStatus, to: DownloadStatus): boolean {
  return from === to || transitions[from].includes(to);
}

export function transitionDownload(
  item: DownloadItem,
  status: DownloadStatus,
  error?: DownloadError,
): DownloadItem {
  if (!canTransition(item.status, status))
    throw new Error(`Invalid download state transition: ${item.status} -> ${status}`);
  const now = Date.now();
  return {
    ...item,
    status,
    error,
    updatedAt: now,
    ...(status === 'starting' && !item.startedAt ? { startedAt: now } : {}),
    ...(status === 'complete' ? { completedAt: now, progress: 100 } : {}),
  };
}

export function retryDownload(item: DownloadItem): DownloadItem {
  if (!['interrupted', 'failed', 'cancelled'].includes(item.status))
    throw new Error('Only interrupted, failed, or cancelled downloads can be retried.');
  return transitionDownload({ ...item, error: undefined }, 'queued');
}
