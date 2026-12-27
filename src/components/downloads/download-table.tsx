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
import type { DownloadSortKey } from '@src/utils/download-view';
import {
  CATEGORY_LABELS,
  formatBytes,
  formatDate,
  formatDuration,
  formatSpeed,
  getHost,
  STATUS_LABELS,
} from './download-format';

const categoryIcons: Record<DownloadCategory, typeof File> = {
  documents: FileText,
  images: FileImage,
  videos: FileVideo,
  audio: FileAudio,
  archives: FolderArchive,
  software: Archive,
  other: File,
};

interface DownloadTableProps {
  items: DownloadItem[];
  selectedIds: Set<string>;
  sortKey: DownloadSortKey;
  sortDirection: 'asc' | 'desc';
  onSort: (key: DownloadSortKey) => void;
  onSelect: (id: string, selected: boolean) => void;
  onSelectAll: (selected: boolean) => void;
  onAction: (action: DownloadAction, id: string) => void;
  onDetails: (item: DownloadItem) => void;
  onContextMenu: (event: React.MouseEvent, item: DownloadItem) => void;
}

function SortHeader({
  label,
  sortKey,
  activeKey,
  direction,
  onSort,
}: {
  label: string;
  sortKey: DownloadSortKey;
  activeKey: DownloadSortKey;
  direction: 'asc' | 'desc';
  onSort: (key: DownloadSortKey) => void;
}) {
  return (
    <button type="button" className="odm-table-sort" onClick={() => onSort(sortKey)}>
      {label}
      {activeKey === sortKey && <span aria-hidden="true">{direction === 'asc' ? ' ↑' : ' ↓'}</span>}
    </button>
  );
}

function getRemaining(item: DownloadItem): string {
  if (!item.totalBytes || !item.speedBytesPerSecond || item.speedBytesPerSecond <= 0) return '—';
  return formatDuration((item.totalBytes - item.receivedBytes) / item.speedBytesPerSecond);
}

export function DownloadTable({
  items,
  selectedIds,
  sortKey,
  sortDirection,
  onSort,
  onSelect,
  onSelectAll,
  onAction,
  onDetails,
  onContextMenu,
}: DownloadTableProps) {
  const allSelected = items.length > 0 && items.every((item) => selectedIds.has(item.id));
  return (
    <div className="odm-table-wrap">
      <table className="odm-table">
        <thead>
          <tr>
            <th className="odm-table-check">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={(event) => onSelectAll(event.target.checked)}
                aria-label="Select all visible downloads"
              />
            </th>
            <th>
              <SortHeader
                label="Filename"
                sortKey="filename"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
            </th>
            <th>
              <SortHeader
                label="Size"
                sortKey="size"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
            </th>
            <th>
              <SortHeader
                label="Status"
                sortKey="status"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
            </th>
            <th>
              <SortHeader
                label="Progress"
                sortKey="progress"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
            </th>
            <th>Remaining</th>
            <th>Speed</th>
            <th>
              <SortHeader
                label="Date"
                sortKey="date"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
            </th>
            <th>
              <SortHeader
                label="Category"
                sortKey="category"
                activeKey={sortKey}
                direction={sortDirection}
                onSort={onSort}
              />
            </th>
            <th className="odm-table-actions">
              <span className="sr-only">Actions</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {items.map((item) => {
            const Icon = categoryIcons[item.category];
            const isSelected = selectedIds.has(item.id);
            const isActive = ['starting', 'downloading', 'paused'].includes(item.status);
            const isRetryable = ['interrupted', 'cancelled'].includes(item.status);
            return (
              <tr
                key={item.id}
                className={cn(isSelected && 'is-selected')}
                onContextMenu={(event) => onContextMenu(event, item)}
              >
                <td className="odm-table-check">
                  <input
                    type="checkbox"
                    checked={isSelected}
                    onChange={(event) => onSelect(item.id, event.target.checked)}
                    aria-label={`Select ${item.filename}`}
                  />
                </td>
                <td>
                  <div className="odm-file-cell">
                    <span className="odm-file-icon" aria-hidden="true">
                      <Icon size={16} />
                    </span>
                    <span className="odm-file-copy">
                      <button
                        type="button"
                        className="odm-file-name"
                        onClick={() => onDetails(item)}
                      >
                        {item.filename}
                      </button>
                      <span className="odm-file-host">
                        {getHost(item.url)}
                        {item.media && ` · ${item.media.kind} · ${item.media.format.toUpperCase()}`}
                      </span>
                    </span>
                  </div>
                </td>
                <td className="odm-number-cell">
                  {formatBytes(item.totalBytes ?? item.receivedBytes)}
                </td>
                <td>
                  <span className={cn('odm-status', `odm-status-${item.status}`)}>
                    {STATUS_LABELS[item.status]}
                  </span>
                </td>
                <td className="odm-progress-cell">
                  <div className="odm-progress-line">
                    <div
                      className="odm-progress-track"
                      role="progressbar"
                      aria-label={`${item.filename} progress`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={item.progress}
                    >
                      <span style={{ width: `${item.progress}%` }} />
                    </div>
                    <span className="odm-progress-value">
                      {item.progress > 0 ? `${Math.round(item.progress)}%` : '—'}
                    </span>
                  </div>
                  <span className="odm-table-muted">
                    {item.error?.message ?? `${formatBytes(item.receivedBytes)} received`}
                  </span>
                </td>
                <td className="odm-number-cell">{getRemaining(item)}</td>
                <td className="odm-number-cell">{formatSpeed(item.speedBytesPerSecond)}</td>
                <td className="odm-date-cell">
                  {formatDate(item.completedAt ?? item.startedAt ?? item.createdAt)}
                </td>
                <td>{CATEGORY_LABELS[item.category]}</td>
                <td className="odm-table-actions">
                  <div className="odm-row-actions">
                    {isActive && item.status !== 'paused' && (
                      <Button
                        className="odm-icon-button"
                        aria-label={`Pause ${item.filename}`}
                        onClick={() => onAction('pause', item.id)}
                      >
                        <Pause size={14} />
                      </Button>
                    )}
                    {item.status === 'paused' && (
                      <Button
                        className="odm-icon-button"
                        aria-label={`Resume ${item.filename}`}
                        onClick={() => onAction('resume', item.id)}
                      >
                        <Play size={14} />
                      </Button>
                    )}
                    {isRetryable && (
                      <Button
                        className="odm-icon-button"
                        aria-label={`Retry ${item.filename}`}
                        onClick={() => onAction('retry', item.id)}
                      >
                        <RotateCcw size={14} />
                      </Button>
                    )}
                    {isActive && (
                      <Button
                        className="odm-icon-button odm-danger-button"
                        aria-label={`Cancel ${item.filename}`}
                        onClick={() => onAction('cancel', item.id)}
                      >
                        <Square size={13} />
                      </Button>
                    )}
                    <Button className="odm-text-button" onClick={() => onDetails(item)}>
                      Details
                    </Button>
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
