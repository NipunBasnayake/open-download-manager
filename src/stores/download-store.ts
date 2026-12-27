import { create } from 'zustand';
import { browser } from 'wxt/browser';
import { sendMessage } from '@src/core/messaging/client';
import type { DownloadItem, MediaDownloadInfo } from '@src/types/domain';

interface DownloadStore {
  downloads: DownloadItem[];
  loading: boolean;
  error?: string;
  refresh: () => Promise<void>;
  start: (url: string, media?: MediaDownloadInfo) => Promise<void>;
  action: (type: 'pause' | 'resume' | 'cancel' | 'retry', id: string) => Promise<void>;
}

export const useDownloadStore = create<DownloadStore>((set) => ({
  downloads: [],
  loading: true,
  refresh: async () => {
    set({ loading: true, error: undefined });
    const response = await sendMessage<
      { ok: true; downloads: DownloadItem[] } | { ok: false; error: string }
    >({ type: 'downloads:list' });
    if (response.ok) set({ downloads: response.downloads, loading: false });
    else set({ error: response.error, loading: false });
  },
  start: async (url, media) => {
    const response = await sendMessage<{ ok: true } | { ok: false; error: string }>({
      type: 'downloads:start',
      options: { url, ...(media ? { media } : {}) },
    });
    if (!response.ok) throw new Error(response.error);
  },
  action: async (type, id) => {
    const response = await sendMessage<{ ok: true } | { ok: false; error: string }>({
      type: `downloads:${type}`,
      id,
    } as never);
    if (!response.ok) throw new Error(response.error);
  },
}));

export function subscribeToDownloadUpdates(refresh: () => Promise<void>): () => void {
  const listener = (message: unknown): void => {
    if (
      typeof message === 'object' &&
      message !== null &&
      'type' in message &&
      message.type === 'downloads:updated'
    )
      void refresh();
  };
  browser.runtime.onMessage.addListener(listener);
  return () => browser.runtime.onMessage.removeListener(listener);
}
