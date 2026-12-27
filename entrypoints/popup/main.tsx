/* eslint-disable react-refresh/only-export-components */
import { useEffect, useMemo, useState } from 'react';
import { ArrowUpRight, ExternalLink, Search, Settings, Video } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { Button } from '@src/components/ui/button';
import { Input } from '@src/components/ui/input';
import { DownloadRow } from '@src/components/downloads/download-row';
import { formatBytes, formatSpeed } from '@src/components/downloads/download-format';
import { subscribeToDownloadUpdates, useDownloadStore } from '@src/stores/download-store';
import { sendMessage } from '@src/core/messaging/client';
import { applyTheme } from '@src/utils/theme';
import { BRAND_LOGO_PATH } from '@src/constants';
import '@src/styles/global.css';

function Popup() {
  const { downloads, refresh, start, action } = useDownloadStore();
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    void refresh();
    return subscribeToDownloadUpdates(refresh);
  }, [refresh]);
  useEffect(() => {
    void sendMessage<
      | { ok: true; settings: { theme: 'classic' | 'system' | 'light' | 'dark' } }
      | { ok: false; error: string }
    >({ type: 'settings:get' }).then((response) => {
      if (response.ok) applyTheme(response.settings.theme);
    });
  }, []);
  const active = downloads.filter((item) =>
    ['starting', 'downloading', 'paused'].includes(item.status),
  );
  const totalReceived = downloads.reduce((sum, item) => sum + item.receivedBytes, 0);
  const activeSpeed = active.reduce((sum, item) => sum + (item.speedBytesPerSecond ?? 0), 0);
  const recent = useMemo(() => downloads.slice(0, 4), [downloads]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError('');
    try {
      await start(url.trim());
      setUrl('');
      await refresh();
    } catch (value) {
      setError(value instanceof Error ? value.message : 'Could not start download.');
    }
  };
  return (
    <div className="odm-popup">
      <header className="odm-popup-header">
        <div className="odm-page-title">
          <span className="odm-app-mark">
            <img src={BRAND_LOGO_PATH} alt="" />
          </span>
          <div>
            <p className="odm-eyebrow">Open Download Manager</p>
            <h1>Quick downloads</h1>
          </div>
        </div>
        <a href="options.html" className="odm-icon-button" aria-label="Open options">
          <Settings size={15} />
        </a>
      </header>
      <form className="odm-quick-add" onSubmit={(event) => void submit(event)}>
        <Input
          value={url}
          onChange={(event) => setUrl(event.target.value)}
          placeholder="Paste a download URL"
          aria-label="Download URL"
        />
        <Button type="submit" className="odm-primary-button" aria-label="Start download">
          <ArrowUpRight size={16} />
        </Button>
      </form>
      {error && (
        <p className="odm-error" role="alert">
          {error}
        </p>
      )}
      <div className="odm-popup-stats">
        <div>
          <strong>{active.length}</strong>
          <span>Active</span>
        </div>
        <div>
          <strong>{downloads.length}</strong>
          <span>Total</span>
        </div>
        <div>
          <strong>{formatBytes(totalReceived)}</strong>
          <span>Received</span>
        </div>
        <div>
          <strong>{formatSpeed(activeSpeed)}</strong>
          <span>Speed</span>
        </div>
      </div>
      <div className="odm-section-heading">
        <span>Recent downloads</span>
        <a href="manager.html">
          View all <ExternalLink size={12} />
        </a>
      </div>
      <div className="odm-popup-list">
        {recent.map((item) => (
          <DownloadRow
            key={item.id}
            item={item}
            onAction={(actionName) => void action(actionName, item.id)}
          />
        ))}
        {recent.length === 0 && (
          <div className="odm-popup-empty">
            <Search size={20} />
            <span>No downloads yet</span>
          </div>
        )}
      </div>
      <a href="manager.html?view=media" className="odm-popup-media-link">
        <Video size={14} /> Open media workspace
      </a>
      <footer className="odm-popup-footer">
        <span>Native browser transfers</span>
        <a href="manager.html">
          Open manager <ExternalLink size={12} />
        </a>
      </footer>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<Popup />);
