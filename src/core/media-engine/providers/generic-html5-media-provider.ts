import { detectDirectMedia } from '../detectors/media-source-detector';
import type { MediaDetection, MediaProvider, MediaSourceInput } from '../types';

export class GenericHtml5MediaProvider implements MediaProvider {
  readonly id = 'generic-html5-media';
  readonly name = 'HTML5 media source';

  canHandle(input: MediaSourceInput): boolean {
    return input.sourceKind === 'html5-media' && detectDirectMedia(input) !== undefined;
  }

  detect(input: MediaSourceInput): MediaDetection {
    const detected = detectDirectMedia(input);
    if (!detected) throw new Error('The supplied HTML5 source is not a supported media file.');
    return {
      status: 'supported',
      url: detected.url.toString(),
      providerId: this.id,
      providerName: this.name,
      message: 'Ready to download the supplied HTML5 media source.',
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
        sourceKind: 'html5-media',
        authorized: true,
        ...(detected.size !== undefined ? { size: detected.size } : {}),
      },
    };
  }
}
