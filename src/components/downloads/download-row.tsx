import {
  Archive,
  File,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  FolderArchive,
  MoreHorizontal,
  Pause,
  Play,
  RotateCcw,
  X,
} from 'lucide-react';
import { Button } from '@src/components/ui/button';
import { cn } from '@src/utils/cn';
import type { DownloadCategory, DownloadItem } from '@src/types/domain';

const categoryIcons: Record<DownloadCategory, typeof File> = {
  documents: FileText,
  images: FileImage,
  videos: FileVideo,
  audio: FileAudio,
  archives: FolderArchive,
  software: Archive,
  other: File,
};
const statusLabels: Record<DownloadItem['status'], string> = {
  queued: 'Queued',
  starting: 'Starting',
  downloading: 'Downloading',
  paused: 'Paused',
  complete: 'Completed',
  interrupted: 'Interrupted',
  failed: 'Failed',
  cancelled: 'Cancelled',
};

function formatBytes(bytes?: number): string {
  if (bytes === undefined || bytes === 0) return '—';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / 1024 ** index).toFixed(index === 0 ? 0 : 1)} ${units[index]}`;
}

function formatTime(timestamp?: number): string {
  if (!timestamp) return '—';
  return new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(
    timestamp,
  );
}

function formatSpeed(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  return `${formatBytes(bytes)}/s`;
}

export function DownloadRow({
  item,
  onAction,
}: {
  item: DownloadItem;
  onAction: (action: 'pause' | 'resume' | 'cancel' | 'retry') => void;
}) {
  const Icon = categoryIcons[item.category];
  const isActive = ['starting', 'downloading', 'paused'].includes(item.status);
  const canCancel = ['queued', 'starting', 'downloading', 'paused'].includes(item.status);
  const speed = formatSpeed(item.speedBytesPerSecond);
  return (
    <article className="group rounded-xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950">
      <div className="flex items-start gap-3">
        <div className="rounded-lg bg-cyan-50 p-2 text-cyan-700 dark:bg-cyan-950/60 dark:text-cyan-300">
          <Icon size={18} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <h3 className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                {item.filename}
              </h3>
              <p className="mt-1 truncate text-xs text-slate-500">{item.url}</p>
            </div>
            <span
              className={cn(
                'shrink-0 rounded-full px-2 py-1 text-[11px] font-medium',
                item.status === 'complete'
                  ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300'
                  : ['interrupted', 'failed'].includes(item.status)
                    ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/40 dark:text-rose-300'
                    : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300',
              )}
            >
              {statusLabels[item.status]}
            </span>
          </div>
          <div className="mt-3">
            <div className="mb-1 flex justify-between text-xs text-slate-500">
              <span>
                {item.error?.message ??
                  `${formatBytes(item.receivedBytes)}${item.totalBytes ? ` of ${formatBytes(item.totalBytes)}` : ''}${speed ? ` · ${speed}` : ''}`}
              </span>
              <span>{item.progress > 0 ? `${Math.round(item.progress)}%` : ''}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
              <div
                className={cn(
                  'h-full rounded-full bg-cyan-500 transition-all',
                  ['interrupted', 'failed'].includes(item.status) && 'bg-rose-500',
                )}
                style={{ width: `${item.progress}%` }}
              />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-between gap-3 text-[11px] text-slate-500">
            <span>{formatTime(item.completedAt ?? item.startedAt ?? item.createdAt)}</span>
            <div className="flex gap-1 opacity-70 transition group-hover:opacity-100">
              {isActive && item.status !== 'paused' && (
                <Button
                  aria-label="Pause download"
                  className="h-7 w-7 p-0 hover:bg-slate-100 dark:hover:bg-slate-800"
                  onClick={() => onAction('pause')}
                >
                  <Pause size={14} />
                </Button>
              )}
              {item.status === 'paused' && (
                <Button
                  aria-label="Resume download"
                  className="h-7 w-7 p-0 hover:bg-slate-100 dark:hover:bg-slate-800"
                  onClick={() => onAction('resume')}
                >
                  <Play size={14} />
                </Button>
              )}
              {['interrupted', 'failed', 'cancelled'].includes(item.status) && (
                <Button
                  aria-label="Retry download"
                  className="h-7 w-7 p-0 hover:bg-slate-100 dark:hover:bg-slate-800"
                  onClick={() => onAction('retry')}
                >
                  <RotateCcw size={14} />
                </Button>
              )}
              {canCancel && (
                <Button
                  aria-label="Cancel download"
                  className="h-7 w-7 p-0 text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40"
                  onClick={() => onAction('cancel')}
                >
                  <X size={14} />
                </Button>
              )}
              <Button
                aria-label="More download actions"
                className="h-7 w-7 p-0 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <MoreHorizontal size={14} />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </article>
  );
}
