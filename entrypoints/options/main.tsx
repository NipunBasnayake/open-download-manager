/* eslint-disable react-refresh/only-export-components */
import { useEffect, useState } from 'react';
import { Bell, Moon, Save, SlidersHorizontal } from 'lucide-react';
import { createRoot } from 'react-dom/client';
import { AppShell } from '@src/components/layout/app-shell';
import { Button } from '@src/components/ui/button';
import { sendMessage } from '@src/core/messaging/client';
import type { DownloadSettings } from '@src/types/domain';
import { applyTheme } from '@src/utils/theme';
import '@src/styles/global.css';

function Options() {
  const [settings, setSettings] = useState<DownloadSettings>();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    void sendMessage<{ ok: true; settings: DownloadSettings } | { ok: false; error: string }>({
      type: 'settings:get',
    }).then((response) => {
      if (response.ok) {
        setSettings(response.settings);
        applyTheme(response.settings.theme);
      } else setError(response.error);
    });
  }, []);
  if (!settings)
    return (
      <AppShell>
        <div className="odm-empty">
          <strong>{error || 'Loading settings…'}</strong>
        </div>
      </AppShell>
    );
  const update = (patch: Partial<DownloadSettings>) => {
    const next = { ...settings, ...patch };
    setSettings(next);
    if (patch.theme) applyTheme(next.theme);
  };
  const save = async () => {
    setError('');
    const response = await sendMessage<{ ok: true } | { ok: false; error: string }>({
      type: 'settings:update',
      settings: {
        maxConcurrentDownloads: settings.maxConcurrentDownloads,
        defaultDownloadBehavior: settings.defaultDownloadBehavior,
        notificationsEnabled: settings.notificationsEnabled,
        theme: settings.theme,
      },
    });
    if (!response.ok) {
      setError(response.error);
      return;
    }
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };
  return (
    <AppShell>
      <div className="odm-settings-page">
        <header className="odm-page-header">
          <div>
            <p className="odm-eyebrow">Application preferences</p>
            <h1>Options</h1>
            <p className="odm-page-subtitle">
              Tune how Open Download Manager behaves in this browser.
            </p>
          </div>
          <a className="odm-link-button" href="manager.html">
            Back to downloads
          </a>
        </header>
        <section className="odm-settings-panel">
          <div className="odm-setting-row">
            <SlidersHorizontal size={18} />
            <div className="odm-setting-copy">
              <h2>Downloads</h2>
              <p>Keep the browser’s native download engine in control.</p>
              <label className="odm-field">
                <span>Maximum simultaneous downloads</span>
                <select
                  className="odm-select"
                  value={settings.maxConcurrentDownloads}
                  onChange={(event) =>
                    update({ maxConcurrentDownloads: Number(event.target.value) })
                  }
                >
                  {[1, 2, 3, 4, 5, 6].map((number) => (
                    <option key={number}>{number}</option>
                  ))}
                </select>
              </label>
              <label className="odm-field">
                <span>Default download behavior</span>
                <select
                  className="odm-select"
                  value={settings.defaultDownloadBehavior}
                  onChange={(event) =>
                    update({
                      defaultDownloadBehavior: event.target
                        .value as DownloadSettings['defaultDownloadBehavior'],
                    })
                  }
                >
                  <option value="automatic">Download automatically</option>
                  <option value="ask">Ask where to save each file</option>
                </select>
              </label>
            </div>
          </div>
          <div className="odm-setting-row">
            <Bell size={18} />
            <div className="odm-setting-copy">
              <h2>Notifications</h2>
              <p>Completion notifications use an optional browser permission.</p>
              <label className="odm-checkbox">
                <input
                  type="checkbox"
                  checked={settings.notificationsEnabled}
                  onChange={async (event) => {
                    if (event.target.checked)
                      await sendMessage({ type: 'permissions:notifications' });
                    update({ notificationsEnabled: event.target.checked });
                  }}
                />
                <span>Notify me when downloads finish</span>
              </label>
            </div>
          </div>
          <div className="odm-setting-row">
            <Moon size={18} />
            <div className="odm-setting-copy">
              <h2>Appearance</h2>
              <p>
                Classic is the default Open Download Manager interface. System follows your browser
                preference.
              </p>
              <label className="odm-field">
                <span>Theme</span>
                <select
                  className="odm-select"
                  value={settings.theme}
                  onChange={(event) =>
                    update({ theme: event.target.value as DownloadSettings['theme'] })
                  }
                >
                  <option value="classic">Classic</option>
                  <option value="system">System</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </label>
            </div>
          </div>
        </section>
        <div className="odm-settings-footer">
          <Button className="odm-primary-button" onClick={() => void save()}>
            <Save size={15} /> Save settings
          </Button>
          {saved && <span className="odm-saved">Saved</span>}
          {error && (
            <span className="odm-error" role="alert">
              {error}
            </span>
          )}
        </div>
      </div>
    </AppShell>
  );
}

createRoot(document.getElementById('root')!).render(<Options />);
