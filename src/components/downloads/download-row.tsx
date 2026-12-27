import {
  Archive,
  File,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  FolderArchive,
  Pause,
  Play,
  RotateCcw,
  Square,
} from 'lucide-react';
import { Button } from '@src/components/ui/button';
import { cn } from '@src/utils/cn';
import type { DownloadCategory, DownloadItem } from '@src/types/domain';
import type { DownloadAction } from '@src/stores/download-store';
import { formatBytes, formatDate, STATUS_LABELS } from './download-format';

const categoryIcons: Record<DownloadCategory, typeof File> = {
  documents: FileText,
  images: FileImage,
  videos: FileVideo,
  audio: FileAudio,
  archives: FolderArchive,
  software: Archive,
  other: File,
};

function formatMedia(item: DownloadItem): string | undefined {
  if (!item.media) return undefined;
  return `${item.media.kind} · ${item.media.format.toUpperCase()}`;
}

export function DownloadRow({
  item,
  onAction,
}: {
  item: DownloadItem;
  onAction: (action: DownloadAction) => void;
}) {
  const Icon = categoryIcons[item.category];
  const isActive = ['starting', 'downloading', 'paused'].includes(item.status);
  const mediaLabel = formatMedia(item);
  return (
    <article className="odm-popup-row">
      <div className="odm-file-icon" aria-hidden="true">
        <Icon size={15} />
      </div>
      <div className="odm-popup-row-copy">
        <strong>{item.filename}</strong>
        <span>
          {item.error?.message ??
            `${formatBytes(item.receivedBytes)}${item.totalBytes ? ` / ${formatBytes(item.totalBytes)}` : ''}`}
        </span>
        {mediaLabel && <span className="odm-media-label">{mediaLabel} · authorized media</span>}
        <div className="odm-progress-track">
          <span
            className={cn(['interrupted', 'failed'].includes(item.status) && 'is-danger')}
            style={{ width: `${item.progress}%` }}
          />
        </div>
      </div>
      <span className={cn('odm-status', `odm-status-${item.status}`)}>
        {STATUS_LABELS[item.status]}
      </span>
      <div className="odm-popup-row-actions">
        {isActive && item.status !== 'paused' && (
          <Button
            className="odm-icon-button"
            aria-label="Pause download"
            onClick={() => onAction('pause')}
          >
            <Pause size={13} />
          </Button>
        )}
        {item.status === 'paused' && (
          <Button
            className="odm-icon-button"
            aria-label="Resume download"
            onClick={() => onAction('resume')}
          >
            <Play size={13} />
          </Button>
        )}
        {['interrupted', 'failed', 'cancelled'].includes(item.status) && (
          <Button
            className="odm-icon-button"
            aria-label="Retry download"
            onClick={() => onAction('retry')}
          >
            <RotateCcw size={13} />
          </Button>
        )}
        {isActive && (
          <Button
            className="odm-icon-button odm-danger-button"
            aria-label="Cancel download"
            onClick={() => onAction('cancel')}
          >
            <Square size={12} />
          </Button>
        )}
      </div>
      <span className="odm-popup-date">
        {formatDate(item.completedAt ?? item.startedAt ?? item.createdAt)}
      </span>
    </article>
  );
}
