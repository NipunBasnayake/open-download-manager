import { browser } from 'wxt/browser';
import {
  BrowserDownloadEngine,
  type BrowserDownloadRecord,
} from '@src/core/download-engine/browser-download-engine';
import { QueueManager } from '@src/core/queue/queue-manager';
import { repository } from '@src/core/storage/repository';
import { retryDownload } from '@src/utils/download-state';
import { validateDownloadUrl } from '@src/utils/url';
import type { DownloadItem } from '@src/types/domain';
import type { Message, MessageResponse } from '@src/types/messages';

export default defineBackground(() => {
  const engine = new BrowserDownloadEngine(browser.downloads);
  const queue = new QueueManager(repository, engine);

  const broadcast = async (): Promise<void> => {
    await browser.runtime.sendMessage({ type: 'downloads:updated' }).catch(() => undefined);
  };

  const syncBrowserEvent = async (event: BrowserDownloadRecord): Promise<void> => {
    const normalized = engine.normalize(event);
    const existing = await repository.getByBrowserId(event.id);
    const speedBytesPerSecond =
      existing && normalized.receivedBytes > existing.receivedBytes
        ? ((normalized.receivedBytes - existing.receivedBytes) /
            Math.max(1, Date.now() - existing.updatedAt)) *
          1000
        : undefined;
    const item: DownloadItem = existing
      ? {
          ...existing,
          ...normalized,
          id: existing.id,
          createdAt: existing.createdAt,
          updatedAt: Date.now(),
          ...(speedBytesPerSecond !== undefined ? { speedBytesPerSecond } : {}),
        }
      : normalized;
    await repository.saveDownload(item);
    if (item.status === 'complete' && existing?.status !== 'complete') {
      const settings = await repository.getSettings();
      if (settings.notificationsEnabled) {
        await browser.notifications
          .create(`download-${item.id}`, {
            type: 'basic',
            title: 'Download complete',
            message: item.filename,
            iconUrl: browser.runtime.getURL('/icons/icon.svg'),
          })
          .catch(() => undefined);
      }
    }
    await queue.onFinished();
    await broadcast();
  };

  browser.downloads.onCreated.addListener((item) => void syncBrowserEvent(item));
  browser.downloads.onChanged.addListener((delta) => {
    void (async () => {
      const existing = await repository.getByBrowserId(delta.id);
      if (!existing) return;
      const next = await browser.downloads.search({ id: delta.id });
      if (next[0]) await syncBrowserEvent(next[0]);
    })();
  });

  browser.runtime.onInstalled.addListener(() => {
    void repository.getSettings();
    void browser.contextMenus.removeAll().then(() =>
      browser.contextMenus.create({
        id: 'download-with-odm',
        title: 'Download with Open Download Manager',
        contexts: ['link'],
      }),
    );
  });
  browser.runtime.onStartup.addListener(() => void queue.process());
  browser.contextMenus.onClicked.addListener((info) => {
    if (info.menuItemId === 'download-with-odm' && info.linkUrl) void queue.enqueue(info.linkUrl);
  });
  browser.action.onClicked.addListener(
    () => void browser.tabs.create({ url: browser.runtime.getURL('/manager.html') }),
  );

  // The WebExtensions runtime listener intentionally returns a promise response.
  // eslint-disable-next-line @typescript-eslint/no-misused-promises
  browser.runtime.onMessage.addListener((message: Message): Promise<MessageResponse> =>
    handleMessage(message),
  );

  async function handleMessage(message: Message): Promise<MessageResponse> {
    try {
      switch (message.type) {
        case 'downloads:list':
          return { ok: true, downloads: await repository.listDownloads() };
        case 'downloads:start': {
          validateDownloadUrl(message.options.url);
          const item = await queue.enqueue(message.options.url, message.options.filename);
          await broadcast();
          return { ok: true, item };
        }
        case 'downloads:pause':
          await engine.pause(message.id);
          return { ok: true };
        case 'downloads:resume':
          await engine.resume(message.id);
          return { ok: true };
        case 'downloads:cancel':
          await engine.cancel(message.id);
          return { ok: true };
        case 'downloads:retry': {
          const item = await repository.getDownload(message.id);
          if (!item) return { ok: false, error: 'Download not found.' };
          await repository.saveDownload(retryDownload(item));
          await repository.saveQueueItem({
            id: item.id,
            url: item.url,
            filename: item.filename,
            createdAt: Date.now(),
            attempts: 0,
          });
          await queue.process();
          return { ok: true };
        }
        case 'settings:get':
          return { ok: true, settings: await repository.getSettings() };
        case 'settings:update': {
          const settings = await repository.updateSettings(message.settings);
          await queue.process();
          return { ok: true, settings };
        }
        case 'permissions:notifications': {
          const granted = await browser.permissions.request({ permissions: ['notifications'] });
          return { ok: true, granted };
        }
      }
    } catch (error) {
      return { ok: false, error: error instanceof Error ? error.message : 'Something went wrong.' };
    }
  }
});
