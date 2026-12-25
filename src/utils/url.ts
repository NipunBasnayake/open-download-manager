export function validateDownloadUrl(value: string): URL {
  const trimmed = value.trim();
  if (!trimmed) throw new Error('Enter a download URL.');

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new Error('Enter a valid URL.');
  }

  if (!['http:', 'https:'].includes(parsed.protocol)) {
    throw new Error('Only HTTP and HTTPS downloads are supported.');
  }
  if (!parsed.hostname) throw new Error('The URL must include a hostname.');
  return parsed;
}

export function redactUrl(value: string): string {
  try {
    const url = new URL(value);
    url.username = '';
    url.password = '';
    url.search = '';
    return url.toString();
  } catch {
    return '[invalid-url]';
  }
}
