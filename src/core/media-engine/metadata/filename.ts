const FALLBACK_FILENAME = 'media-download';

export function normalizeFilename(value: string | undefined, fallback = FALLBACK_FILENAME): string {
  const candidate = value?.trim() || fallback;
  const withoutPath = candidate.split(/[\\/]/).pop() ?? fallback;
  const cleaned = [...withoutPath]
    .map((character) => {
      const code = character.charCodeAt(0);
      return code < 32 || code === 127 || '<>:"|?*'.includes(character) ? '_' : character;
    })
    .join('')
    .replace(/\s+/g, ' ')
    .replace(/^\.+/, '')
    .trim();
  return (cleaned || fallback).slice(0, 180);
}

export function filenameFromUrl(url: URL, extension?: string): string {
  const segment = url.pathname.split('/').pop() ?? '';
  let decoded: string;
  try {
    decoded = decodeURIComponent(segment);
  } catch {
    decoded = segment;
  }
  const filename = normalizeFilename(decoded);
  if (!extension || filename === FALLBACK_FILENAME)
    return extension ? `${filename}.${extension}` : filename;
  if (!/\.[a-z0-9]{1,8}$/i.test(filename)) return `${filename}.${extension}`;
  return filename;
}
