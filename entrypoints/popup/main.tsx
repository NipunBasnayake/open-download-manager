/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react';
import { ArrowUpRight, Download, ExternalLink, Link as LinkIcon, Video } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { Button } from '@src/components/ui/button';
import { Input } from '@src/components/ui/input';
import { DownloadRow } from '@src/components/downloads/download-row';
import { subscribeToDownloadUpdates, useDownloadStore } from '@src/stores/download-store';
import { sendMessage } from '@src/core/messaging/client';
import { applyTheme } from '@src/utils/theme';
import '@src/styles/global.css';

function Popup() {
  const { downloads, refresh, start, action } = useDownloadStore();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    void refresh();
  }, [refresh]);
  useEffect(() => subscribeToDownloadUpdates(refresh), [refresh]);
  useEffect(() => {
    void sendMessage<
      { ok: true; settings: { theme: 'system' | 'light' | 'dark' } } | { ok: false; error: string }
    >({ type: 'settings:get' }).then((response) => {
      if (response.ok) applyTheme(response.settings.theme);
    });
  }, []);
  const active = downloads.filter((item) =>
    ['starting', 'downloading', 'paused'].includes(item.status),
  );
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      await start(url);
      setUrl('');
      await refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start download.');
    }
  };
  return (
    <div className="w-[380px] bg-slate-50 p-4 text-slate-900 dark:bg-slate-950 dark:text-white">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="rounded-lg bg-cyan-500 p-2 text-white">
            <Download size={16} />
          </div>
          <div>
            <p className="text-sm font-semibold">Open Download Manager</p>
            <p className="text-xs text-slate-500">
              {active.length} active download{active.length === 1 ? '' : 's'}
            </p>
          </div>
        </div>
        <a
          href="manager.html"
          title="Open manager"
          className="rounded-md p-2 text-slate-500 hover:bg-white dark:hover:bg-slate-900"
        >
          <ExternalLink size={16} />
        </a>
      </div>
      <form onSubmit={(event) => void submit(event)} className="mt-4 flex gap-2">
        <div className="relative flex-1">
          <LinkIcon className="absolute left-3 top-2.5 text-slate-400" size={15} />
          <Input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="Paste a download URL"
            className="pl-9"
            aria-label="Download URL"
          />
        </div>
        <Button type="submit" className="bg-cyan-500 text-white hover:bg-cyan-600">
          <ArrowUpRight size={16} />
        </Button>
      </form>
      {error && (
        <p role="alert" className="mt-2 text-xs text-rose-600">
          {error}
        </p>
      )}
      <div className="mt-4 space-y-2">
        {downloads.slice(0, 3).map((item) => (
          <DownloadRow
            key={item.id}
            item={item}
            onAction={(actionName) => void action(actionName, item.id)}
          />
        ))}
        {downloads.length === 0 && (
          <p className="py-7 text-center text-sm text-slate-500">No downloads yet</p>
        )}
      </div>
      <a
        href="manager.html?view=media"
        className="mt-3 flex items-center justify-center gap-2 rounded-lg border border-cyan-200 bg-cyan-50 py-2 text-xs font-medium text-cyan-700 hover:border-cyan-300 dark:border-cyan-900 dark:bg-cyan-950/30 dark:text-cyan-300"
      >
        <Video size={14} />
        Open media workspace
      </a>
      <a
        href="manager.html"
        className="mt-3 flex items-center justify-center rounded-lg border border-slate-200 bg-white py-2 text-xs font-medium text-slate-600 hover:border-cyan-300 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300"
      >
        View all downloads
      </a>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
