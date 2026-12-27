import { validateDownloadUrl } from '@src/utils/url';
import { DirectMediaProvider } from './providers/direct-media-provider';
import { AuthorizedOriginalMediaProvider } from './providers/authorized-original-media-provider';
import { GenericHtml5MediaProvider } from './providers/generic-html5-media-provider';
import { createPlatformProviders } from './providers/platform-providers';
import type { MediaDetection, MediaProvider, MediaSourceInput } from './types';

export class MediaProviderRegistry {
  private readonly providers: MediaProvider[];

  constructor(
    providers: MediaProvider[] = [
      ...createPlatformProviders(),
      new AuthorizedOriginalMediaProvider(),
      new GenericHtml5MediaProvider(),
      new DirectMediaProvider(),
    ],
  ) {
    this.providers = providers;
  }

  detect(input: MediaSourceInput): MediaDetection {
    const url = validateDownloadUrl(input.url);
    const normalizedInput = { ...input, url: url.toString() };
    const provider = this.providers.find((candidate) => candidate.canHandle(normalizedInput));
    if (!provider) {
      return {
        status: 'unsupported',
        url: url.toString(),
        providerId: 'unsupported',
        providerName: 'Unsupported source',
        message:
          'This is not a supported direct media source. HTML pages and protected streams are not downloaded.',
      };
    }
    return provider.detect(normalizedInput);
  }
}

export const mediaProviderRegistry = new MediaProviderRegistry();
