import type { DownloadItem, DownloadOptions, DownloadResult } from '@src/types/domain';

export interface DownloadEngine {
  start(options: DownloadOptions): Promise<DownloadResult>;
  pause(id: string): Promise<void>;
  resume(id: string): Promise<void>;
  cancel(id: string): Promise<void>;
  get(id: string): Promise<DownloadItem | null>;
  list(): Promise<DownloadItem[]>;
}
