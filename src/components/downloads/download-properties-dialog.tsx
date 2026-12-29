import { X } from 'lucide-react';
import { Button } from '@src/components/ui/button';
import type { DownloadItem } from '@src/types/domain';
import {
  CATEGORY_LABELS,
  formatBytes,
  formatDate,
  formatSpeed,
  STATUS_LABELS,
} from './download-format';

export function DownloadPropertiesDialog({
  item,
  onClose,
  onAction,
}: {
  item?: DownloadItem;
  onClose: () => void;
  onAction: (action: 'open' | 'show' | 'delete', id: string) => void;
}) {
  if (!item) return null;
  return (
    <div className="odm-dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <section
        className="odm-dialog odm-properties-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="properties-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="odm-dialog-header">
          <div>
            <p className="odm-eyebrow">Download record</p>
            <h2 id="properties-title">Download properties</h2>
          </div>
          <Button
            type="button"
            className="odm-icon-button"
            aria-label="Close dialog"
            onClick={onClose}
          >
            <X size={16} />
          </Button>
        </div>
        <dl className="odm-properties-grid">
          <div>
            <dt>Filename</dt>
            <dd>{item.filename}</dd>
          </div>
          <div>
            <dt>Status</dt>
            <dd>{STATUS_LABELS[item.status]}</dd>
          </div>
          <div>
            <dt>Category</dt>
            <dd>{CATEGORY_LABELS[item.category]}</dd>
          </div>
          <div>
            <dt>Size</dt>
            <dd>{formatBytes(item.totalBytes ?? item.receivedBytes)}</dd>
          </div>
          <div>
            <dt>Received</dt>
            <dd>{formatBytes(item.receivedBytes)}</dd>
          </div>
          <div>
            <dt>Observed speed</dt>
            <dd>{formatSpeed(item.speedBytesPerSecond)}</dd>
          </div>
          <div>
            <dt>Created</dt>
            <dd>{formatDate(item.createdAt)}</dd>
          </div>
          <div>
            <dt>Completed</dt>
            <dd>{formatDate(item.completedAt)}</dd>
          </div>
          <div className="odm-property-wide">
            <dt>Source URL</dt>
            <dd className="odm-break-word">{item.url}</dd>
          </div>
          {item.error && (
            <div className="odm-property-wide">
              <dt>Error</dt>
              <dd className="odm-error-text">{item.error.message}</dd>
            </div>
          )}
        </dl>
        <p className="odm-dialog-note">
          Browser-managed transfers expose read-only properties here. Renaming or relocating an
          active file is not supported by the current browser engine.
        </p>
        <div className="odm-dialog-footer">
          <Button
            type="button"
            className="odm-secondary-button"
            onClick={() => onAction('delete', item.id)}
          >
            Remove record
          </Button>
          {item.status === 'complete' && (
            <>
              <Button
                type="button"
                className="odm-secondary-button"
                onClick={() => onAction('show', item.id)}
              >
                Show in folder
              </Button>
              <Button
                type="button"
                className="odm-primary-button"
                onClick={() => onAction('open', item.id)}
              >
                Open file
              </Button>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
