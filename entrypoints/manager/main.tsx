/* eslint-disable react-refresh/only-export-components */
import { useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { DownloadManagerView } from '@src/components/downloads/download-manager-view';
import { MediaWorkspace } from '@src/components/media/media-workspace';
import { sendMessage } from '@src/core/messaging/client';
import { applyTheme } from '@src/utils/theme';
import { AppShell } from '@src/components/layout/app-shell';
import '@src/styles/global.css';

function ManagerEntry() {
  const mediaView = new URLSearchParams(location.search).get('view') === 'media';

  useEffect(() => {
    void sendMessage<
      | { ok: true; settings: { theme: 'classic' | 'system' | 'light' | 'dark' } }
      | { ok: false; error: string }
    >({ type: 'settings:get' }).then((response) => {
      if (response.ok) applyTheme(response.settings.theme);
    });
  }, []);

  if (mediaView)
    return (
      <AppShell>
        <MediaWorkspace />
      </AppShell>
    );
  return <DownloadManagerView />;
}

createRoot(document.getElementById('root')!).render(<ManagerEntry />);
