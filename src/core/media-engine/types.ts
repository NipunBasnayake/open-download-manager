import type { MediaDownloadInfo, MediaKind } from '@src/types/domain';

export type MediaDetectionStatus = 'supported' | 'platform-instructions' | 'unsupported';

export interface MediaSourceInput {
  url: string;
  contentType?: string;
  size?: number;
  authorization?: 'user-authorized' | 'creator-owned';
  sourceKind?: 'direct' | 'html5-media' | 'authorized-original';
}

export interface MediaDetection {
  status: MediaDetectionStatus;
  url: string;
  providerId: string;
  providerName: string;
  message: string;
  instructions?: string;
  filename?: string;
  extension?: string;
  mimeType?: string;
  kind?: MediaKind;
  size?: number;
  media?: MediaDownloadInfo;
}

export interface MediaProvider {
  id: string;
  name: string;
  canHandle(input: MediaSourceInput): boolean;
  detect(input: MediaSourceInput): MediaDetection;
}
