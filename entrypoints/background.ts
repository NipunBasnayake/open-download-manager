import { browser, type Browser } from 'wxt/browser';
import {
  BrowserDownloadEngine,
  type BrowserDownloadRecord,
} from '@src/core/download-engine/browser-download-engine';
import {
  mergeDownloadEvent,
  recoverPersistedDownloads,
} from '@src/core/download-engine/reconciliation';
import { QueueManager } from '@src/core/queue/queue-manager';
import { repository } from '@src/core/storage/repository';
import { retryDownload, transitionDownload } from '@src/utils/download-state';
import { validateDownloadUrl } from '@src/utils/url';
import { MediaDownloadService } from '@src/core/media-engine/media-download-service';
import type { Message, MessageResponse } from '@src/types/messages';

function isMessage(value: unknown): value is Message {
  if (typeof value !== 'object' || value === null || !('type' in value)) return false;
  const type = value.type;
  return (
    typeof type === 'string' &&
    [
      'downloads:updated',
      'downloads:list',
      'downloads:start',
      'downloads:pause',
      'downloads:resume',
      'downloads:cancel',
      'downloads:retry',
      'downloads:delete',
      'downloads:delete-completed',
      'downloads:open',
      'downloads:show',
      'settings:get',
      'settings:update',
      'permissions:notifications',
    ].includes(type)
  );
}

function reportBackgroundError(error: unknown): void {
  console.warn(
    'Open Download Manager background task failed',
    error instanceof Error ? error.message : 'Unknown error',
  );
}

export default defineBackground(() => {
  const engine = new BrowserDownloadEngine(browser.downloads);
  const queue = new QueueManager(repository, engine);
  const mediaService = new MediaDownloadService(queue, repository);

  const broadcast = async (): Promise<void> => {
    await browser.runtime.sendMessage({ type: 'downloads:updated' }).catch(reportBackgroundError);
  };

  const syncBrowserEvent = async (event: BrowserDownloadRecord): Promise<void> => {
    const normalized = engine.normalize(event);
    const existing = await repository.getByBrowserId(event.id);
    const item = mergeDownloadEvent(existing, normalized);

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
          .catch(reportBackgroundError);
      }
    }
    await queue.onFinished();
    await broadcast();
  };

  const reconcilePersistedDownloads = async (): Promise<void> => {
    await recoverPersistedDownloads(repository, engine);
    await queue.process();
    await broadcast();
  };

  const ensureContextMenu = async (): Promise<void> => {
    await browser.contextMenus.removeAll();
    browser.contextMenus.create({
      id: 'download-with-odm',
      title: 'Download with Open Download Manager',
      contexts: ['link'],
    });
  };

  // Register listeners before asynchronous recovery so MV3 worker wake-ups cannot miss events.
  browser.downloads.onCreated.addListener(
    (item) => void syncBrowserEvent(item).catch(reportBackgroundError),
  );
  browser.downloads.onChanged.addListener((delta) => {
    void browser.downloads
      .search({ id: delta.id })
      .then((items) => {
        if (items[0]) return syncBrowserEvent(items[0]);
        return undefined;
      })
      .catch(reportBackgroundError);
  });
  browser.runtime.onInstalled.addListener(() => {
    void repository.getSettings().catch(reportBackgroundError);
    void ensureContextMenu().catch(reportBackgroundError);
  });
  browser.runtime.onStartup.addListener(
    () => void reconcilePersistedDownloads().catch(reportBackgroundError),
  );
  browser.contextMenus.onClicked.addListener((info) => {
    if (info.menuItemId !== 'download-with-odm' || !info.linkUrl) return;
    void (async () => {
      const mediaDetection = mediaService.inspect({
        url: info.linkUrl!,
        authorization: 'user-authorized',
      });
      if (mediaDetection.status === 'platform-instructions') {
        reportBackgroundError(new Error(mediaDetection.instructions ?? mediaDetection.message));
        return;
      }
      if (mediaDetection.status === 'supported') {
        await mediaService.enqueue({ url: info.linkUrl!, authorization: 'user-authorized' });
      } else {
        await queue.enqueue(info.linkUrl!);
      }
      await broadcast();
    })().catch(reportBackgroundError);
  });
  browser.action.onClicked.addListener(
    () =>
      void browser.tabs
        .create({ url: browser.runtime.getURL('/manager.html') })
        .catch(reportBackgroundError),
  );
  const handleRuntimeMessage = (
    message: unknown,
    sender: Browser.runtime.MessageSender,
  ): Promise<MessageResponse> => {
    if (sender.id !== undefined && sender.id !== browser.runtime.id)
      return Promise.resolve({ ok: false, error: 'Untrusted message sender.' });
    if (!isMessage(message)) return Promise.resolve({ ok: false, error: 'Invalid message.' });
    return handleMessage(message);
  };
  // WebExtensions supports promise responses from runtime message listeners.
  // eslint-disable-next-line @typescript-eslint/no-misused-promises
  browser.runtime.onMessage.addListener(handleRuntimeMessage);

  void reconcilePersistedDownloads().catch(reportBackgroundError);
  void ensureContextMenu().catch(reportBackgroundError);

  async function handleMessage(message: Message): Promise<MessageResponse> {
    try {
      switch (message.type) {
        case 'downloads:updated':
          return { ok: true };
        case 'downloads:list':
          return { ok: true, downloads: await repository.listDownloads() };
        case 'downloads:start':
          validateDownloadUrl(message.options.url);
          if (message.options.media) {
            await mediaService.enqueue(
              {
                url: message.options.url,
                sourceKind: message.options.media.sourceKind,
                authorization:
                  message.options.media.sourceKind === 'authorized-original'
                    ? 'creator-owned'
                    : 'user-authorized',
              },
              message.options.filename,
            );
          } else {
            await queue.enqueue(message.options.url, message.options.filename);
          }
          await broadcast();
          return { ok: true };
        case 'downloads:pause': {
          const item = await repository.getDownload(message.id);
          if (!item) return { ok: false, error: 'Download not found.' };
          await engine.pause(message.id);
          await repository.saveDownload(transitionDownload(item, 'paused'));
          await broadcast();
          return { ok: true };
        }
        case 'downloads:resume': {
          const item = await repository.getDownload(message.id);
          if (!item) return { ok: false, error: 'Download not found.' };
          await engine.resume(message.id);
          await repository.saveDownload(transitionDownload(item, 'downloading'));
          await queue.process();
          await broadcast();
          return { ok: true };
        }
        case 'downloads:cancel': {
          const item = await repository.getDownload(message.id);
          if (!item) return { ok: false, error: 'Download not found.' };
          if (item.status === 'queued') {
            await repository.saveDownload(transitionDownload(item, 'cancelled'));
            await repository.removeQueueItem(item.id);
          } else {
            await engine.cancel(message.id);
            if (item.status !== 'complete' && item.status !== 'cancelled')
              await repository.saveDownload(transitionDownload(item, 'cancelled'));
          }
          await queue.process();
          await broadcast();
          return { ok: true };
        }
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
            ...(item.media ? { media: item.media } : {}),
          });
          await queue.process();
          await broadcast();
          return { ok: true };
        }
        case 'downloads:delete': {
          const item = await repository.getDownload(message.id);
          if (!item) return { ok: false, error: 'Download not found.' };
          if (item.browserDownloadId !== undefined)
            await browser.downloads.erase({ id: item.browserDownloadId });
          await repository.removeDownload(item.id);
          await repository.removeQueueItem(item.id);
          await broadcast();
          return { ok: true };
        }
        case 'downloads:delete-completed': {
          const completed = (await repository.listDownloads()).filter(
            (item) => item.status === 'complete',
          );
          for (const item of completed) {
            if (item.browserDownloadId !== undefined)
              await browser.downloads.erase({ id: item.browserDownloadId });
            await repository.removeDownload(item.id);
          }
          await broadcast();
          return { ok: true };
        }
        case 'downloads:open': {
          const item = await repository.getDownload(message.id);
          if (item?.browserDownloadId === undefined)
            return { ok: false, error: 'Download is not ready to open.' };
          await browser.downloads.open(item.browserDownloadId);
          return { ok: true };
        }
        case 'downloads:show': {
          const item = await repository.getDownload(message.id);
          if (item?.browserDownloadId === undefined)
            return { ok: false, error: 'Download is not ready to show.' };
          browser.downloads.show(item.browserDownloadId);
          return { ok: true };
        }
        case 'settings:get':
          return { ok: true, settings: await repository.getSettings() };
        case 'settings:update': {
          const settings = await repository.updateSettings(message.settings);
          await queue.process();
          await broadcast();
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
