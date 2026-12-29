import type { DownloadCategory, DownloadItem } from '@src/types/domain';

export type DownloadFilter =
  | 'all'
  | 'active'
  | 'queued'
  | 'complete'
  | 'interrupted'
  | 'cancelled'
  | `category:${DownloadCategory}`;
export type DownloadSortKey = 'filename' | 'size' | 'status' | 'progress' | 'date' | 'category';

export function matchesDownloadFilter(item: DownloadItem, filter: DownloadFilter): boolean {
  if (filter === 'all') return true;
  if (filter === 'active') return ['starting', 'downloading', 'paused'].includes(item.status);
  if (filter.startsWith('category:')) return item.category === filter.slice(9);
  return item.status === filter;
}

export function filterDownloads(
  downloads: DownloadItem[],
  filter: DownloadFilter,
  query: string,
): DownloadItem[] {
  const needle = query.trim().toLowerCase();
  return downloads.filter(
    (item) =>
      matchesDownloadFilter(item, filter) &&
      (!needle ||
        item.filename.toLowerCase().includes(needle) ||
        item.url.toLowerCase().includes(needle)),
  );
}

export function sortDownloads(
  downloads: DownloadItem[],
  sortKey: DownloadSortKey,
  direction: 'asc' | 'desc',
): DownloadItem[] {
  return [...downloads].sort((left, right) => {
    let comparison = 0;
    if (sortKey === 'filename') comparison = left.filename.localeCompare(right.filename);
    if (sortKey === 'size')
      comparison =
        (left.totalBytes ?? left.receivedBytes) - (right.totalBytes ?? right.receivedBytes);
    if (sortKey === 'status') comparison = left.status.localeCompare(right.status);
    if (sortKey === 'progress') comparison = left.progress - right.progress;
    if (sortKey === 'date') comparison = left.createdAt - right.createdAt;
    if (sortKey === 'category') comparison = left.category.localeCompare(right.category);
    return direction === 'asc' ? comparison : -comparison;
  });
}

export function toggleSelection(current: Set<string>, id: string, selected: boolean): Set<string> {
  const next = new Set(current);
  if (selected) next.add(id);
  else next.delete(id);
  return next;
}

export function getDownloadStats(downloads: DownloadItem[]) {
  const active = downloads.filter((item) =>
    ['starting', 'downloading', 'paused'].includes(item.status),
  );
  return {
    activeCount: active.length,
    completedCount: downloads.filter((item) => item.status === 'complete').length,
    totalReceived: downloads.reduce((sum, item) => sum + item.receivedBytes, 0),
    activeSpeed: active.reduce((sum, item) => sum + (item.speedBytesPerSecond ?? 0), 0),
  };
}
