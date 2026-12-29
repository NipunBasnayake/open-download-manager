export type DownloadStatus =
  | 'queued'
  | 'starting'
  | 'downloading'
  | 'paused'
  | 'complete'
  | 'interrupted'
  | 'failed'
  | 'cancelled';

export type DownloadCategory =
  'documents' | 'images' | 'videos' | 'audio' | 'archives' | 'software' | 'other';

export type MediaKind = 'video' | 'audio' | 'image';
export type MediaSourceKind = 'direct' | 'html5-media' | 'authorized-original';

export interface MediaDownloadInfo {
  kind: MediaKind;
  format: string;
  mimeType?: string;
  providerId: string;
  sourceKind: MediaSourceKind;
  authorized: boolean;
  size?: number;
}

export interface DownloadError {
  code: string;
  message: string;
  occurredAt: number;
  retryable: boolean;
}

export interface DownloadItem {
  id: string;
  browserDownloadId?: number;
  url: string;
  filename: string;
  mimeType?: string;
  category: DownloadCategory;
  status: DownloadStatus;
  totalBytes?: number;
  receivedBytes: number;
  progress: number;
  speedBytesPerSecond?: number;
  startedAt?: number;
  completedAt?: number;
  createdAt: number;
  updatedAt: number;
  error?: DownloadError;
  media?: MediaDownloadInfo;
}

export interface DownloadQueueItem {
  id: string;
  url: string;
  filename?: string;
  createdAt: number;
  attempts: number;
  nextAttemptAt?: number;
  media?: MediaDownloadInfo;
}

export interface DownloadSettings {
  id: 'settings';
  maxConcurrentDownloads: number;
  defaultDownloadBehavior: 'ask' | 'automatic';
  notificationsEnabled: boolean;
  theme: 'classic' | 'system' | 'light' | 'dark';
  updatedAt: number;
}

export interface BrowserDownloadEvent {
  id: number;
  url?: string;
  filename?: string;
  mime?: string;
  state?: 'in_progress' | 'complete' | 'interrupted';
  totalBytes?: number;
  bytesReceived?: number;
  paused?: boolean;
  error?: string;
  startTime?: string;
  endTime?: string;
}

export interface DownloadOptions {
  url: string;
  filename?: string;
  saveAs?: boolean;
  media?: MediaDownloadInfo;
}

export interface DownloadResult {
  browserDownloadId: number;
  item: DownloadItem;
}

export interface OriginalMediaItem {
  id: string;
  filename: string;
  mimeType: string;
  category: Extract<DownloadCategory, 'images' | 'videos' | 'audio'>;
  size: number;
  createdAt: number;
  lastModified?: number;
  blob: Blob;
}
