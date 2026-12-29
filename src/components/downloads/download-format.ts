import type { DownloadCategory, DownloadItem } from '@src/types/domain';

export const CATEGORY_LABELS: Record<DownloadCategory, string> = {
  documents: 'Documents',
  images: 'Images',
  videos: 'Video',
  audio: 'Music',
  archives: 'Compressed',
  software: 'Programs',
  other: 'Other',
};

export const STATUS_LABELS: Record<DownloadItem['status'], string> = {
  queued: 'Queued',
  starting: 'Starting',
  downloading: 'Downloading',
  paused: 'Paused',
  complete: 'Completed',
  interrupted: 'Interrupted',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

export function formatBytes(bytes?: number): string {
  if (bytes === undefined || bytes === 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

export function formatDate(timestamp?: number): string {
  if (!timestamp) return '—';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    timestamp,
  );
}

export function formatDuration(seconds?: number): string {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) return '—';
  const rounded = Math.ceil(seconds);
  if (rounded < 60) return `${rounded}s`;
  const minutes = Math.floor(rounded / 60);
  const remainder = rounded % 60;
  if (minutes < 60) return `${minutes}m ${remainder}s`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

export function formatSpeed(bytesPerSecond?: number): string {
  return bytesPerSecond && bytesPerSecond > 0 ? `${formatBytes(bytesPerSecond)}/s` : '—';
}

export function getHost(url: string): string {
  try {
    return new URL(url).hostname;
  } catch {
    return url;
  }
}
