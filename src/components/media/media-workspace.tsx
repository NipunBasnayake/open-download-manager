import { useEffect, useState } from 'react';
import { CheckCircle2, FileAudio, FileImage, FileVideo, Info, Search, Upload } from 'lucide-react';
import { useDownloadStore } from '@src/stores/download-store';
import { mediaProviderRegistry } from '@src/core/media-engine/provider-registry';
import { MediaDownloadService } from '@src/core/media-engine/media-download-service';
import { repository } from '@src/core/storage/repository';
import { Button } from '@src/components/ui/button';
import { Input } from '@src/components/ui/input';
import { DownloadRow } from '@src/components/downloads/download-row';
import type { MediaDetection } from '@src/core/media-engine/types';
import type { MediaKind, OriginalMediaItem } from '@src/types/domain';

const mediaService = new MediaDownloadService(undefined, repository);

function formatBytes(bytes?: number): string {
  if (bytes === undefined) return 'Unknown size';
  if (bytes === 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function OriginalIcon({ category }: { category: OriginalMediaItem['category'] }) {
  if (category === 'videos') return <FileVideo size={18} />;
  if (category === 'audio') return <FileAudio size={18} />;
  return <FileImage size={18} />;
}

export function MediaWorkspace() {
  const { downloads, refresh, start, action } = useDownloadStore();
  const [url, setUrl] = useState('');
  const [sourceKind, setSourceKind] = useState<'direct' | 'html5-media'>('direct');
  const [mediaKind, setMediaKind] = useState<'auto' | MediaKind>('auto');
  const [detection, setDetection] = useState<MediaDetection>();
  const [error, setError] = useState('');
  const [originals, setOriginals] = useState<OriginalMediaItem[]>([]);
  const [historyQuery, setHistoryQuery] = useState('');

  useEffect(() => {
    void mediaService.listOriginals().then(setOriginals);
    void refresh();
  }, [refresh]);

  const inspect = () => {
    setError('');
    setDetection(undefined);
    try {
      const nextDetection = mediaProviderRegistry.detect({
        url,
        sourceKind,
        authorization: 'user-authorized',
      });
      if (mediaKind !== 'auto' && nextDetection.kind && nextDetection.kind !== mediaKind) {
        setError(`This source is ${nextDetection.kind}, not ${mediaKind}.`);
        return;
      }
      setDetection(nextDetection);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not inspect this source.');
    }
  };

  const download = async () => {
    if (!detection?.media) return;
    setError('');
    try {
      await start(detection.url, detection.media);
      setUrl('');
      setDetection(undefined);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the media download.');
    }
  };

  const importOriginal = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      await mediaService.importOriginal(file);
      setOriginals(await mediaService.listOriginals());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not import the original media file.');
    } finally {
      event.target.value = '';
    }
  };

  const mediaHistory = downloads.filter(
    (item) =>
      item.media &&
      (item.filename.toLowerCase().includes(historyQuery.toLowerCase()) ||
        item.url.toLowerCase().includes(historyQuery.toLowerCase())),
  );

  return (
    <div className="mx-auto max-w-6xl px-5 py-7 sm:px-8">
      <header className="border-b border-slate-200 pb-6 dark:border-slate-800">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-600">
          Media workspace
        </p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Authorized media downloads</h1>
        <p className="mt-1 max-w-2xl text-sm text-slate-500">
          Download direct media files you own or are authorized to access. Protected streams and
          platform pages are not extracted.
        </p>
      </header>

      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-950">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Download media</h2>
            <p className="mt-1 text-sm text-slate-500">Paste a direct HTTP or HTTPS media URL.</p>
          </div>
          <select
            value={sourceKind}
            onChange={(event) => setSourceKind(event.target.value as typeof sourceKind)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
            aria-label="Media source type"
          >
            <option value="direct">Direct media file</option>
            <option value="html5-media">HTML5 media source</option>
          </select>
        </div>
        <div className="mt-3 flex items-center gap-2">
          <label htmlFor="media-kind" className="text-xs font-medium text-slate-500">
            Media type
          </label>
          <select
            id="media-kind"
            value={mediaKind}
            onChange={(event) => setMediaKind(event.target.value as typeof mediaKind)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
          >
            <option value="auto">Detect automatically</option>
            <option value="video">Video</option>
            <option value="audio">Audio</option>
            <option value="image">Image</option>
          </select>
        </div>
        <div className="mt-4 flex gap-2">
          <Input
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/video.mp4"
            aria-label="Media URL"
          />
          <Button
            type="button"
            onClick={inspect}
            className="bg-slate-900 px-4 text-white hover:bg-slate-700 dark:bg-white dark:text-slate-900"
          >
            Inspect
          </Button>
        </div>
        {detection && (
          <div className="mt-4 rounded-lg bg-slate-50 p-4 text-sm dark:bg-slate-900">
            <div className="flex items-start gap-2">
              {detection.status === 'supported' ? (
                <CheckCircle2 className="text-emerald-500" size={18} />
              ) : (
                <Info className="text-cyan-500" size={18} />
              )}
              <div className="min-w-0 flex-1">
                <p className="font-medium">{detection.message}</p>
                <p className="mt-1 text-slate-500">Provider: {detection.providerName}</p>
                {detection.instructions && (
                  <p className="mt-2 text-slate-600 dark:text-slate-300">
                    {detection.instructions}
                  </p>
                )}
                {detection.media && (
                  <p className="mt-2 text-slate-500">
                    {detection.kind} · {detection.extension?.toUpperCase()} ·{' '}
                    {formatBytes(detection.size)} · {detection.filename}
                  </p>
                )}
                {detection.media && (
                  <Button
                    type="button"
                    onClick={() => void download()}
                    className="mt-3 bg-cyan-500 text-white hover:bg-cyan-600"
                  >
                    Download authorized media
                  </Button>
                )}
              </div>
            </div>
          </div>
        )}
      </section>

      <section className="mt-6 rounded-xl border border-cyan-200 bg-cyan-50/60 p-5 dark:border-cyan-900 dark:bg-cyan-950/20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">Creator originals</h2>
            <p className="mt-1 text-sm text-slate-500">
              Import the actual original file from this device. No watermark or attribution
              processing is performed.
            </p>
          </div>
          <label className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-cyan-500 px-3 py-2 text-sm font-medium text-white hover:bg-cyan-600">
            <Upload size={16} /> Import original
            <input
              type="file"
              accept="video/*,audio/*,image/*"
              className="sr-only"
              onChange={(event) => void importOriginal(event)}
            />
          </label>
        </div>
        {originals.length > 0 && (
          <div className="mt-4 grid gap-2">
            {originals.map((item) => (
              <div
                key={item.id}
                className="flex items-center gap-3 rounded-lg bg-white p-3 text-sm dark:bg-slate-950"
              >
                <span className="text-cyan-600">
                  <OriginalIcon category={item.category} />
                </span>
                <span className="min-w-0 flex-1 truncate font-medium">{item.filename}</span>
                <span className="text-xs text-slate-500">{formatBytes(item.size)}</span>
              </div>
            ))}
          </div>
        )}
      </section>
      <section className="mt-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="font-semibold">Media history</h2>
            <p className="mt-1 text-sm text-slate-500">Downloads started from this workspace.</p>
          </div>
          <div className="relative w-full sm:w-64">
            <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
            <Input
              value={historyQuery}
              onChange={(event) => setHistoryQuery(event.target.value)}
              placeholder="Search media"
              className="pl-9"
              aria-label="Search media history"
            />
          </div>
        </div>
        {mediaHistory.length > 0 ? (
          <div className="mt-4 grid gap-3">
            {mediaHistory.map((item) => (
              <DownloadRow
                key={item.id}
                item={item}
                onAction={(actionName) => void action(actionName, item.id)}
              />
            ))}
          </div>
        ) : (
          <div className="mt-4 rounded-xl border border-dashed border-slate-300 py-12 text-center dark:border-slate-700">
            <p className="text-sm text-slate-500">No media downloads yet.</p>
          </div>
        )}
      </section>
      {error && (
        <p role="alert" className="mt-4 text-sm text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}
