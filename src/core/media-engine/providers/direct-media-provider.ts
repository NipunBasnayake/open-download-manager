import { detectDirectMedia } from '../detectors/media-source-detector';
import { normalizeFilename } from '../metadata/filename';
import type { MediaDetection, MediaProvider, MediaSourceInput } from '../types';

export class DirectMediaProvider implements MediaProvider {
  readonly id = 'direct-media';
  readonly name = 'Direct media';

  canHandle(input: MediaSourceInput): boolean {
    return detectDirectMedia(input) !== undefined;
  }

  detect(input: MediaSourceInput): MediaDetection {
    const detected = detectDirectMedia(input);
    if (!detected) throw new Error('The URL is not a supported direct media file.');
    return {
      status: 'supported',
      url: detected.url.toString(),
      providerId: this.id,
      providerName: this.name,
      message: 'Ready to download the direct media file.',
      filename: normalizeFilename(detected.filename),
      extension: detected.format.extension,
      mimeType: detected.format.mimeType,
      kind: detected.format.kind,
      size: detected.size,
      media: {
        kind: detected.format.kind,
        format: detected.format.extension,
        mimeType: detected.format.mimeType,
        providerId: this.id,
        sourceKind: 'direct',
        authorized: true,
        ...(detected.size !== undefined ? { size: detected.size } : {}),
      },
    };
  }
}
