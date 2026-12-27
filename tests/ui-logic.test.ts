import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS } from '@src/constants';
import type { DownloadItem } from '@src/types/domain';
import { resolveTheme } from '@src/utils/theme';
import {
  filterDownloads,
  getDownloadStats,
  sortDownloads,
  toggleSelection,
} from '@src/utils/download-view';

const downloads: DownloadItem[] = [
  {
    id: 'one',
    url: 'https://example.com/report.pdf',
    filename: 'report.pdf',
    category: 'documents',
    status: 'complete',
    totalBytes: 1000,
    receivedBytes: 1000,
    progress: 100,
    createdAt: 1,
    updatedAt: 1,
  },
  {
    id: 'two',
    url: 'https://example.com/archive.zip',
    filename: 'archive.zip',
    category: 'archives',
    status: 'downloading',
    totalBytes: 2000,
    receivedBytes: 500,
    progress: 25,
    speedBytesPerSecond: 100,
    createdAt: 2,
    updatedAt: 2,
  },
];

describe('classic manager view logic', () => {
  it('defaults to the Classic theme and resolves explicit theme choices', () => {
    expect(DEFAULT_SETTINGS.theme).toBe('classic');
    expect(resolveTheme('classic')).toBe('classic');
    expect(resolveTheme('light')).toBe('light');
    expect(resolveTheme('dark')).toBe('dark');
  });

  it('filters by category, status, and search text', () => {
    expect(filterDownloads(downloads, 'category:documents', '').map((item) => item.id)).toEqual([
      'one',
    ]);
    expect(filterDownloads(downloads, 'active', '').map((item) => item.id)).toEqual(['two']);
    expect(filterDownloads(downloads, 'all', 'archive').map((item) => item.id)).toEqual(['two']);
  });

  it('sorts without mutating the source list', () => {
    expect(sortDownloads(downloads, 'filename', 'asc').map((item) => item.filename)).toEqual([
      'archive.zip',
      'report.pdf',
    ]);
    expect(downloads[0]?.filename).toBe('report.pdf');
  });

  it('supports multi-selection and real status-bar statistics', () => {
    const selected = toggleSelection(toggleSelection(new Set<string>(), 'one', true), 'two', true);
    expect([...selected]).toEqual(['one', 'two']);
    expect(toggleSelection(selected, 'one', false)).toEqual(new Set(['two']));
    expect(getDownloadStats(downloads)).toEqual({
      activeCount: 1,
      completedCount: 1,
      totalReceived: 1500,
      activeSpeed: 100,
    });
  });
});
