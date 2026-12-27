import { validateDownloadUrl } from '@src/utils/url';
import type { MediaDetection, MediaProvider, MediaSourceInput } from '../types';

interface PlatformDefinition {
  id: string;
  name: string;
  hosts: string[];
  instructions: string;
}

const platforms: PlatformDefinition[] = [
  {
    id: 'tiktok',
    name: 'TikTok',
    hosts: ['tiktok.com', 'www.tiktok.com', 'vm.tiktok.com'],
    instructions:
      'Use TikTok’s official save/export controls or provide an original source you own.',
  },
  {
    id: 'instagram',
    name: 'Instagram',
    hosts: ['instagram.com', 'www.instagram.com'],
    instructions:
      'Use Instagram’s official download/export controls or provide an original source you own.',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    hosts: ['youtube.com', 'www.youtube.com', 'youtu.be', 'm.youtube.com'],
    instructions: 'Use YouTube’s official download or creator-export tools where available.',
  },
  {
    id: 'facebook',
    name: 'Facebook',
    hosts: ['facebook.com', 'www.facebook.com', 'm.facebook.com'],
    instructions:
      'Use Facebook’s official download/export controls or provide an original source you own.',
  },
];

function hostMatches(hostname: string, allowedHost: string): boolean {
  return hostname === allowedHost || hostname.endsWith(`.${allowedHost}`);
}

export class PlatformMediaProvider implements MediaProvider {
  readonly id: string;
  readonly name: string;
  private readonly definition: PlatformDefinition;

  constructor(definition: PlatformDefinition) {
    this.definition = definition;
    this.id = `platform-${definition.id}`;
    this.name = definition.name;
  }

  canHandle(input: MediaSourceInput): boolean {
    const url = validateDownloadUrl(input.url);
    return this.definition.hosts.some((host) => hostMatches(url.hostname, host));
  }

  detect(input: MediaSourceInput): MediaDetection {
    const url = validateDownloadUrl(input.url);
    return {
      status: 'platform-instructions',
      url: url.toString(),
      providerId: this.id,
      providerName: this.name,
      message: `${this.name} page URLs are not direct media sources.`,
      instructions: this.definition.instructions,
    };
  }
}

export function createPlatformProviders(): MediaProvider[] {
  return platforms.map((platform) => new PlatformMediaProvider(platform));
}
