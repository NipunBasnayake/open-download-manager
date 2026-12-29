import { create } from 'zustand';
import { browser } from 'wxt/browser';
import { sendMessage } from '@src/core/messaging/client';
import type { DownloadItem, MediaDownloadInfo } from '@src/types/domain';
import type { Message } from '@src/types/messages';

export type DownloadAction = 'pause' | 'resume' | 'cancel' | 'retry' | 'delete' | 'open' | 'show';
type StartMetadata = string | MediaDownloadInfo;

interface DownloadStore {
  downloads: DownloadItem[];
  loading: boolean;
  error?: string;
  refresh: () => Promise<void>;
  start: (url: string, metadata?: StartMetadata) => Promise<void>;
  action: (type: DownloadAction, id: string) => Promise<void>;
  deleteCompleted: () => Promise<void>;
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
  start: async (url, metadata) => {
    const options =
      typeof metadata === 'string'
        ? { url, filename: metadata }
        : { url, ...(metadata ? { media: metadata } : {}) };
    const response = await sendMessage<{ ok: true } | { ok: false; error: string }>({
      type: 'downloads:start',
      options,
    });
    if (!response.ok) throw new Error(response.error);
  },
  action: async (type, id) => {
    const message: Message =
      type === 'pause'
        ? { type: 'downloads:pause', id }
        : type === 'resume'
          ? { type: 'downloads:resume', id }
          : type === 'cancel'
            ? { type: 'downloads:cancel', id }
            : type === 'retry'
              ? { type: 'downloads:retry', id }
              : type === 'delete'
                ? { type: 'downloads:delete', id }
                : type === 'open'
                  ? { type: 'downloads:open', id }
                  : { type: 'downloads:show', id };
    const response = await sendMessage<{ ok: true } | { ok: false; error: string }>(message);
    if (!response.ok) throw new Error(response.error);
  },
  deleteCompleted: async () => {
    const response = await sendMessage<{ ok: true } | { ok: false; error: string }>({
      type: 'downloads:delete-completed',
    });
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
