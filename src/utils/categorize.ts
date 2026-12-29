import type { DownloadCategory } from '@src/types/domain';

const categoryMimeTypes: Record<DownloadCategory, string[]> = {
  documents: [
    'application/pdf',
    'text/plain',
    'text/csv',
    'application/msword',
    'application/vnd.openxmlformats-officedocument',
  ],
  images: ['image/'],
  videos: ['video/'],
  audio: ['audio/'],
  archives: [
    'application/zip',
    'application/x-rar',
    'application/x-7z',
    'application/gzip',
    'application/x-tar',
  ],
  software: [
    'application/x-msdownload',
    'application/vnd.apple.installer',
    'application/x-sh',
    'application/x-executable',
  ],
  other: [],
};

const extensionCategories: Record<string, DownloadCategory> = {
  pdf: 'documents',
  doc: 'documents',
  docx: 'documents',
  txt: 'documents',
  csv: 'documents',
  xls: 'documents',
  xlsx: 'documents',
  jpg: 'images',
  jpeg: 'images',
  png: 'images',
  gif: 'images',
  webp: 'images',
  avif: 'images',
  svg: 'images',
  mp4: 'videos',
  webm: 'videos',
  mov: 'videos',
  avi: 'videos',
  mkv: 'videos',
  mp3: 'audio',
  wav: 'audio',
  ogg: 'audio',
  flac: 'audio',
  m4a: 'audio',
  aac: 'audio',
  zip: 'archives',
  rar: 'archives',
  '7z': 'archives',
  gz: 'archives',
  tar: 'archives',
  exe: 'software',
  msi: 'software',
  dmg: 'software',
  deb: 'software',
  rpm: 'software',
  apk: 'software',
};

export function categorizeDownload(filename: string, mimeType?: string): DownloadCategory {
  const normalizedMime = mimeType?.toLowerCase().split(';')[0]?.trim();
  if (normalizedMime) {
    for (const [category, types] of Object.entries(categoryMimeTypes)) {
      if (types.some((type) => normalizedMime.startsWith(type)))
        return category as DownloadCategory;
    }
  }
  const extension = filename.toLowerCase().split('.').pop() ?? '';
  return extensionCategories[extension] ?? 'other';
}
