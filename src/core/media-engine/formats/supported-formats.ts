import type { MediaKind } from '@src/types/domain';

export interface MediaFormat {
  extension: string;
  mimeType: string;
  kind: MediaKind;
}

export const SUPPORTED_MEDIA_FORMATS: readonly MediaFormat[] = [
  { extension: 'mp4', mimeType: 'video/mp4', kind: 'video' },
  { extension: 'webm', mimeType: 'video/webm', kind: 'video' },
  { extension: 'mov', mimeType: 'video/quicktime', kind: 'video' },
  { extension: 'mkv', mimeType: 'video/x-matroska', kind: 'video' },
  { extension: 'mp3', mimeType: 'audio/mpeg', kind: 'audio' },
  { extension: 'wav', mimeType: 'audio/wav', kind: 'audio' },
  { extension: 'm4a', mimeType: 'audio/mp4', kind: 'audio' },
  { extension: 'aac', mimeType: 'audio/aac', kind: 'audio' },
  { extension: 'ogg', mimeType: 'audio/ogg', kind: 'audio' },
  { extension: 'flac', mimeType: 'audio/flac', kind: 'audio' },
  { extension: 'jpg', mimeType: 'image/jpeg', kind: 'image' },
  { extension: 'jpeg', mimeType: 'image/jpeg', kind: 'image' },
  { extension: 'png', mimeType: 'image/png', kind: 'image' },
  { extension: 'webp', mimeType: 'image/webp', kind: 'image' },
  { extension: 'gif', mimeType: 'image/gif', kind: 'image' },
  { extension: 'avif', mimeType: 'image/avif', kind: 'image' },
];

export function getMediaFormatByExtension(extension: string): MediaFormat | undefined {
  const normalized = extension.toLowerCase().replace(/^\./, '');
  return SUPPORTED_MEDIA_FORMATS.find((format) => format.extension === normalized);
}

export function getMediaFormatByMimeType(mimeType: string): MediaFormat | undefined {
  const normalized = mimeType.toLowerCase().split(';')[0]?.trim();
  return SUPPORTED_MEDIA_FORMATS.find((format) => format.mimeType === normalized);
}

export function getExtensionFromMimeType(mimeType: string): string | undefined {
  return getMediaFormatByMimeType(mimeType)?.extension;
}
