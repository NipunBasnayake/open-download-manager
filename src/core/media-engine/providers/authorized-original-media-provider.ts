import { detectDirectMedia } from '../detectors/media-source-detector';
import type { MediaDetection, MediaProvider, MediaSourceInput } from '../types';

export class AuthorizedOriginalMediaProvider implements MediaProvider {
  readonly id = 'authorized-original';
  readonly name = 'Authorized original';

  canHandle(input: MediaSourceInput): boolean {
    return input.authorization === 'creator-owned' && detectDirectMedia(input) !== undefined;
  }

  detect(input: MediaSourceInput): MediaDetection {
    const detected = detectDirectMedia(input);
    if (!detected || input.authorization !== 'creator-owned')
      throw new Error('A creator-owned authorization claim is required for original media.');
    return {
      status: 'supported',
      url: detected.url.toString(),
      providerId: this.id,
      providerName: this.name,
      message: 'Ready to download the user-supplied original source.',
      filename: detected.filename,
      extension: detected.format.extension,
      mimeType: detected.format.mimeType,
      kind: detected.format.kind,
      size: detected.size,
      media: {
        kind: detected.format.kind,
        format: detected.format.extension,
        mimeType: detected.format.mimeType,
        providerId: this.id,
        sourceKind: 'authorized-original',
        authorized: true,
        ...(detected.size !== undefined ? { size: detected.size } : {}),
      },
    };
  }
}
