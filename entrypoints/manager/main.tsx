/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState } from 'react';
import { Download, Search, ShieldCheck } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { AppShell } from '@src/components/layout/app-shell';
import { Button } from '@src/components/ui/button';
import { Input } from '@src/components/ui/input';
import { DownloadRow } from '@src/components/downloads/download-row';
import { MediaWorkspace } from '@src/components/media/media-workspace';
import { subscribeToDownloadUpdates, useDownloadStore } from '@src/stores/download-store';
import { sendMessage } from '@src/core/messaging/client';
import { applyTheme } from '@src/utils/theme';
import '@src/styles/global.css';

const filters = [
  ['all', 'All'],
  ['active', 'Active'],
  ['queued', 'Queued'],
  ['complete', 'Completed'],
  ['interrupted', 'Interrupted'],
  ['failed', 'Failed'],
] as const;

function Manager() {
  const { downloads, loading, error, refresh, start, action } = useDownloadStore();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState(new URLSearchParams(location.search).get('filter') ?? 'all');
  const mediaView = new URLSearchParams(location.search).get('view') === 'media';
  const [url, setUrl] = useState('');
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
  const visible = useMemo(
    () =>
      downloads.filter(
        (item) =>
          (filter === 'all' ||
            (filter === 'active' && ['starting', 'downloading', 'paused'].includes(item.status)) ||
            item.status === filter) &&
          (item.filename.toLowerCase().includes(query.toLowerCase()) ||
            item.url.toLowerCase().includes(query.toLowerCase())),
      ),
    [downloads, filter, query],
  );
  if (mediaView)
    return (
      <AppShell>
        <MediaWorkspace />
      </AppShell>
    );
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!url.trim()) return;
    await start(url);
    setUrl('');
    await refresh();
  };
  return (
    <AppShell>
      <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
        <header className="flex flex-col gap-4 border-b border-slate-200 pb-6 dark:border-slate-800 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-600">
              Download workspace
            </p>
            <h1 className="mt-2 text-2xl font-semibold tracking-tight">All downloads</h1>
            <p className="mt-1 text-sm text-slate-500">
              Manage files locally with a clear view of what is happening.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <ShieldCheck size={15} className="text-emerald-500" /> Your download data stays on this
            device
          </div>
        </header>
        <form onSubmit={(event) => void submit(event)} className="mt-6 flex gap-2">
          <Input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="Paste a direct HTTP or HTTPS URL to download"
            aria-label="Download URL"
          />
          <Button type="submit" className="bg-cyan-500 px-5 text-white hover:bg-cyan-600">
            <Download size={16} /> Download
          </Button>
        </form>
        <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-1 overflow-x-auto">
            {filters.map(([value, label]) => (
              <button
                key={value}
                onClick={() => setFilter(value)}
                className={`rounded-lg px-3 py-2 text-sm ${filter === value ? 'bg-slate-900 font-medium text-white dark:bg-white dark:text-slate-900' : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900'}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search downloads"
              className="pl-9"
              aria-label="Search downloads"
            />
          </div>
        </div>
        {error && (
          <p role="alert" className="mt-4 text-sm text-rose-600">
            {error}
          </p>
        )}
        {loading ? (
          <p className="py-16 text-center text-sm text-slate-500">Loading downloadsâ€¦</p>
        ) : visible.length === 0 ? (
          <div className="mt-8 rounded-xl border border-dashed border-slate-300 py-20 text-center dark:border-slate-700">
            <Download className="mx-auto text-slate-300" size={28} />
            <h2 className="mt-3 text-sm font-semibold">No downloads here</h2>
            <p className="mt-1 text-sm text-slate-500">
              Start a direct download or use the context menu on a link.
            </p>
          </div>
        ) : (
          <div className="mt-5 grid gap-3">
            {visible.map((item) => (
              <DownloadRow
                key={item.id}
                item={item}
                onAction={(actionName) => void action(actionName, item.id)}
              />
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

createRoot(document.getElementById('root')!).render(<Manager />);
