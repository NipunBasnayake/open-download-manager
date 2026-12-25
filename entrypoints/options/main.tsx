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
  useEffect(() => {
    void sendMessage<{ ok: true; settings: DownloadSettings } | { ok: false; error: string }>({
      type: 'settings:get',
    }).then((response) => {
      if (response.ok) {
        setSettings(response.settings);
        applyTheme(response.settings.theme);
      }
    });
  }, []);
  if (!settings)
    return (
      <AppShell>
        <div className="p-8 text-sm text-slate-500">Loading settingsâ€¦</div>
      </AppShell>
    );
  const update = (patch: Partial<DownloadSettings>) => setSettings({ ...settings, ...patch });
  const save = async () => {
    await sendMessage({
      type: 'settings:update',
      settings: {
        maxConcurrentDownloads: settings.maxConcurrentDownloads,
        defaultDownloadBehavior: settings.defaultDownloadBehavior,
        notificationsEnabled: settings.notificationsEnabled,
        theme: settings.theme,
      },
    });
    setSaved(true);
    window.setTimeout(() => setSaved(false), 1800);
  };
  return (
    <AppShell>
      <div className="mx-auto max-w-3xl px-5 py-7 sm:px-8">
        <p className="text-xs font-medium uppercase tracking-[0.18em] text-cyan-600">Preferences</p>
        <h1 className="mt-2 text-2xl font-semibold tracking-tight">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          Tune how Open Download Manager behaves in your browser.
        </p>
        <section className="mt-8 divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white dark:divide-slate-800 dark:border-slate-800 dark:bg-slate-950">
          <div className="p-5">
            <div className="flex gap-3">
              <SlidersHorizontal className="mt-0.5 text-cyan-500" size={18} />
              <div className="flex-1">
                <h2 className="text-sm font-semibold">Downloads</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Keep the browser's native download engine in control.
                </p>
                <label className="mt-5 block text-sm">
                  <span className="font-medium">Maximum simultaneous downloads</span>
                  <select
                    value={settings.maxConcurrentDownloads}
                    onChange={(event) =>
                      update({ maxConcurrentDownloads: Number(event.target.value) })
                    }
                    className="mt-2 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    {[1, 2, 3, 4, 5, 6].map((number) => (
                      <option key={number}>{number}</option>
                    ))}
                  </select>
                </label>
                <label className="mt-4 block text-sm">
                  <span className="font-medium">Default download behavior</span>
                  <select
                    value={settings.defaultDownloadBehavior}
                    onChange={(event) =>
                      update({
                        defaultDownloadBehavior: event.target
                          .value as DownloadSettings['defaultDownloadBehavior'],
                      })
                    }
                    className="mt-2 block rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                  >
                    <option value="automatic">Download automatically</option>
                    <option value="ask">Ask where to save each file</option>
                  </select>
                </label>
              </div>
            </div>
          </div>
          <div className="p-5">
            <div className="flex gap-3">
              <Bell className="mt-0.5 text-cyan-500" size={18} />
              <div className="flex-1">
                <h2 className="text-sm font-semibold">Notifications</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Completion notifications use an optional browser permission.
                </p>
                <label className="mt-4 flex items-center gap-3 text-sm">
                  <input
                    type="checkbox"
                    checked={settings.notificationsEnabled}
                    onChange={async (event) => {
                      if (event.target.checked)
                        await sendMessage({ type: 'permissions:notifications' });
                      update({ notificationsEnabled: event.target.checked });
                    }}
                    className="h-4 w-4 accent-cyan-500"
                  />{' '}
                  Notify me when downloads finish
                </label>
              </div>
            </div>
          </div>
          <div className="p-5">
            <div className="flex gap-3">
              <Moon className="mt-0.5 text-cyan-500" size={18} />
              <div className="flex-1">
                <h2 className="text-sm font-semibold">Appearance</h2>
                <p className="mt-1 text-xs text-slate-500">Choose the interface color scheme.</p>
                <select
                  value={settings.theme}
                  onChange={(event) =>
                    update({ theme: event.target.value as DownloadSettings['theme'] })
                  }
                  className="mt-4 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-900"
                >
                  <option value="system">Use system setting</option>
                  <option value="light">Light</option>
                  <option value="dark">Dark</option>
                </select>
              </div>
            </div>
          </div>
        </section>
        <div className="mt-5 flex items-center gap-3">
          <Button onClick={() => void save()} className="bg-cyan-500 text-white hover:bg-cyan-600">
            <Save size={16} /> Save settings
          </Button>
          {saved && <span className="text-sm text-emerald-600">Saved</span>}
        </div>
      </div>
    </AppShell>
  );
}

createRoot(document.getElementById('root')!).render(<Options />);
