import { validateDownloadUrl } from '@src/utils/url';
import { getMediaFormatByExtension, getMediaFormatByMimeType } from '../formats/supported-formats';
import { filenameFromUrl } from '../metadata/filename';
import type { MediaSourceInput } from '../types';

export function extensionFromUrl(url: URL): string | undefined {
  const lastSegment = url.pathname.split('/').pop() ?? '';
  const match = /\.([a-z0-9]+)$/i.exec(matchPathSegment(lastSegment));
  return match?.[1]?.toLowerCase();
}

function matchPathSegment(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
}

export function detectDirectMedia(input: MediaSourceInput) {
  const url = validateDownloadUrl(input.url);
  const extension = extensionFromUrl(url);
  const format =
    (input.contentType ? getMediaFormatByMimeType(input.contentType) : undefined) ??
    (extension ? getMediaFormatByExtension(extension) : undefined);
  if (!format) return undefined;
  return {
    url,
    format,
    filename: filenameFromUrl(url, format.extension),
    size: input.size,
  };
}
