import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@src/components/ui/button';
import { Input } from '@src/components/ui/input';
import { categorizeDownload } from '@src/utils/categorize';
import { CATEGORY_LABELS } from './download-format';

export function AddUrlDialog({
  open,
  onClose,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  onSubmit: (url: string, filename?: string) => Promise<void>;
}) {
  const [url, setUrl] = useState('');
  const [filename, setFilename] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setUrl('');
      setFilename('');
      setError('');
    }
  }, [open]);

  if (!open) return null;
  const category = filename.trim() ? CATEGORY_LABELS[categorizeDownload(filename)] : 'Automatic';
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      await onSubmit(url.trim(), filename.trim() || undefined);
      onClose();
    } catch (value) {
      setError(value instanceof Error ? value.message : 'Could not start this download.');
    }
  };
  return (
    <div className="odm-dialog-backdrop" role="presentation" onMouseDown={onClose}>
      <form
        className="odm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="add-url-title"
        onSubmit={(event) => void submit(event)}
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="odm-dialog-header">
          <div>
            <p className="odm-eyebrow">New transfer</p>
            <h2 id="add-url-title">Add URL</h2>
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
        <label className="odm-field">
          <span>Download URL</span>
          <Input
            autoFocus
            value={url}
            onChange={(event) => setUrl(event.target.value)}
            placeholder="https://example.com/file.zip"
            aria-invalid={Boolean(error)}
          />
        </label>
        <label className="odm-field">
          <span>
            Destination filename <em>optional</em>
          </span>
          <Input
            value={filename}
            onChange={(event) => setFilename(event.target.value)}
            placeholder="Leave blank to use the server filename"
          />
        </label>
        <div className="odm-dialog-facts">
          <span>Category</span>
          <strong>{category}</strong>
          <small>Assigned from the filename or MIME type.</small>
        </div>
        {error && (
          <p className="odm-error" role="alert">
            {error}
          </p>
        )}
        <div className="odm-dialog-footer">
          <Button type="button" className="odm-secondary-button" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" className="odm-primary-button">
            Start download
          </Button>
        </div>
      </form>
    </div>
  );
}
