import { describe, expect, it } from 'vitest';
import { categorizeDownload } from '@src/utils/categorize';
import { canTransition, retryDownload, transitionDownload } from '@src/utils/download-state';
import { validateDownloadUrl } from '@src/utils/url';
import type { DownloadItem } from '@src/types/domain';

const item: DownloadItem = {
  id: '1',
  url: 'https://example.com/a.zip',
  filename: 'a.zip',
  category: 'archives',
  status: 'downloading',
  receivedBytes: 0,
  progress: 0,
  createdAt: 1,
  updatedAt: 1,
};

describe('download utilities', () => {
  it('validates only HTTP and HTTPS URLs', () => {
    expect(validateDownloadUrl('https://example.com/a').hostname).toBe('example.com');
    expect(() => validateDownloadUrl('file:///tmp/a')).toThrow();
  });
  it('prefers MIME categorization and falls back to extension', () => {
    expect(categorizeDownload('photo.bin', 'image/png')).toBe('images');
    expect(categorizeDownload('archive.zip')).toBe('archives');
    expect(categorizeDownload('mystery.bin')).toBe('other');
  });
  it('enforces valid state transitions and retry behavior', () => {
    expect(canTransition('downloading', 'complete')).toBe(true);
    expect(canTransition('complete', 'downloading')).toBe(false);
    const failed = transitionDownload(item, 'interrupted');
    expect(retryDownload(failed).status).toBe('queued');
  });
});
