import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  Download,
  FilePlus2,
  FolderOpen,
  MoreHorizontal,
  Pause,
  Play,
  Search,
  Settings,
  Square,
  Trash2,
} from 'lucide-react';
import { AppShell } from '@src/components/layout/app-shell';
import { Button } from '@src/components/ui/button';
import { Input } from '@src/components/ui/input';
import {
  subscribeToDownloadUpdates,
  type DownloadAction,
  useDownloadStore,
} from '@src/stores/download-store';
import type { DownloadCategory, DownloadItem } from '@src/types/domain';
import { applyTheme } from '@src/utils/theme';
import { sendMessage } from '@src/core/messaging/client';
import { BRAND_LOGO_PATH } from '@src/constants';
import {
  filterDownloads,
  getDownloadStats,
  matchesDownloadFilter,
  sortDownloads,
  toggleSelection,
  type DownloadFilter,
  type DownloadSortKey,
} from '@src/utils/download-view';
import { AddUrlDialog } from './add-url-dialog';
import { DownloadPropertiesDialog } from './download-properties-dialog';
import { DownloadTable } from './download-table';
import { CATEGORY_LABELS, formatBytes, formatSpeed } from './download-format';
import '@src/styles/global.css';

type FilterValue = DownloadFilter;

const statusFilters: Array<[FilterValue, string]> = [
  ['all', 'All Downloads'],
  ['active', 'In Progress'],
  ['queued', 'Queued'],
  ['complete', 'Completed'],
  ['interrupted', 'Failed'],
];
const categoryFilters: DownloadCategory[] = [
  'archives',
  'documents',
  'audio',
  'videos',
  'software',
  'images',
  'other',
];

function getFilterFromLocation(): FilterValue {
  const value = new URLSearchParams(location.search).get('filter');
  if (
    value === 'all' ||
    value === 'active' ||
    value === 'queued' ||
    value === 'complete' ||
    value === 'interrupted' ||
    value === 'cancelled'
  )
    return value;
  if (
    value?.startsWith('category:') &&
    categoryFilters.includes(value.slice(9) as DownloadCategory)
  )
    return value as `category:${DownloadCategory}`;
  return 'all';
}

export function DownloadManagerView({ compact = false }: { compact?: boolean }) {
  const { downloads, loading, error, refresh, start, action, deleteCompleted } = useDownloadStore();
  const [filter, setFilter] = useState<FilterValue>(getFilterFromLocation);
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<DownloadSortKey>('date');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [addOpen, setAddOpen] = useState(false);
  const [propertiesItem, setPropertiesItem] = useState<DownloadItem>();
  const [contextMenu, setContextMenu] = useState<{ item: DownloadItem; x: number; y: number }>();
  const [actionError, setActionError] = useState('');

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
  useEffect(() => {
    setSelectedIds(
      (current) => new Set([...current].filter((id) => downloads.some((item) => item.id === id))),
    );
  }, [downloads]);

  const visible = useMemo(() => {
    return sortDownloads(filterDownloads(downloads, filter, query), sortKey, sortDirection);
  }, [downloads, filter, query, sortDirection, sortKey]);

  const { activeCount, completedCount, totalReceived, activeSpeed } = getDownloadStats(downloads);
  const completedDownloads = downloads.filter((item) => item.status === 'complete');
  const selected = downloads.filter((item) => selectedIds.has(item.id));

  const handleSort = (key: DownloadSortKey) => {
    if (key === sortKey) setSortDirection((direction) => (direction === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDirection(key === 'filename' || key === 'category' ? 'asc' : 'desc');
    }
  };
  const setFilterAndUrl = (next: FilterValue) => {
    setFilter(next);
    const url = new URL(location.href);
    if (next === 'all') url.searchParams.delete('filter');
    else url.searchParams.set('filter', next);
    history.replaceState(null, '', url);
  };
  const runAction = async (actionName: DownloadAction, id: string) => {
    setActionError('');
    try {
      await action(actionName, id);
      await refresh();
      if (actionName === 'delete') setPropertiesItem(undefined);
    } catch (value) {
      setActionError(value instanceof Error ? value.message : 'The action could not be completed.');
    }
  };
  const runSelected = async (actionName: DownloadAction) => {
    for (const item of selected) await runAction(actionName, item.id);
    setSelectedIds(new Set());
  };
  const startSelected = async () => {
    for (const item of selected) {
      if (item.status === 'paused') await runAction('resume', item.id);
      if (item.status === 'interrupted' || item.status === 'cancelled')
        await runAction('retry', item.id);
    }
  };
  const handleDeleteCompleted = async () => {
    setActionError('');
    try {
      await deleteCompleted();
      await refresh();
    } catch (value) {
      setActionError(
        value instanceof Error ? value.message : 'Completed downloads could not be removed.',
      );
    }
  };
  const handleContextMenu = (event: React.MouseEvent, item: DownloadItem) => {
    event.preventDefault();
    setContextMenu({ item, x: event.clientX, y: event.clientY });
  };

  return (
    <AppShell compact={compact}>
      <div className="odm-workspace" onClick={() => setContextMenu(undefined)}>
        <header className="odm-page-header">
          <div className="odm-page-title">
            <span className="odm-app-mark">
              <img src={BRAND_LOGO_PATH} alt="" />
            </span>
            <div>
              <p className="odm-eyebrow">Open Download Manager</p>
              <h1>Downloads</h1>
            </div>
          </div>
          <div className="odm-header-actions">
            <span className="odm-local-note">
              <CheckCircle2 size={14} /> Local browser storage
            </span>
            <a className="odm-link-button" href="options.html">
              <Settings size={15} /> Options
            </a>
          </div>
        </header>
        <div className="odm-toolbar" role="toolbar" aria-label="Download actions">
          <Button className="odm-primary-button" onClick={() => setAddOpen(true)}>
            <FilePlus2 size={15} /> Add URL
          </Button>
          <span className="odm-toolbar-divider" />
          <Button
            className="odm-secondary-button"
            disabled={selected.length === 0}
            onClick={() => void startSelected()}
          >
            <Play size={14} /> Start / Resume
          </Button>
          <Button
            className="odm-secondary-button"
            disabled={!selected.some((item) => ['starting', 'downloading'].includes(item.status))}
            onClick={() => void runSelected('pause')}
          >
            <Pause size={14} /> Pause
          </Button>
          <Button
            className="odm-secondary-button"
            disabled={
              !selected.some((item) => ['starting', 'downloading', 'paused'].includes(item.status))
            }
            onClick={() => void runSelected('cancel')}
          >
            <Square size={13} /> Stop
          </Button>
          <Button
            className="odm-secondary-button"
            disabled={selected.length === 0}
            onClick={() => void runSelected('delete')}
          >
            <Trash2 size={14} /> Delete
          </Button>
          <Button
            className="odm-secondary-button"
            disabled={completedDownloads.length === 0}
            onClick={() => void handleDeleteCompleted()}
          >
            <Trash2 size={14} /> Delete completed
          </Button>
          <span className="odm-toolbar-spacer" />
          <Button
            className="odm-icon-button"
            aria-label="More manager actions"
            data-tooltip="More manager actions"
          >
            <MoreHorizontal size={17} />
          </Button>
        </div>
        <div className="odm-filterbar">
          <div className="odm-filter-tabs" role="tablist" aria-label="Download status filters">
            {statusFilters.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={filter === value ? 'is-active' : ''}
                onClick={() => setFilterAndUrl(value)}
              >
                {label}
                <span>
                  {value === 'all'
                    ? downloads.length
                    : downloads.filter((item) => matchesDownloadFilter(item, value)).length}
                </span>
              </button>
            ))}
          </div>
          <label className="odm-search">
            <Search size={15} aria-hidden="true" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search downloads"
              aria-label="Search downloads"
            />
          </label>
        </div>
        <div className="odm-categorybar" aria-label="Download categories">
          {categoryFilters.map((category) => (
            <button
              key={category}
              type="button"
              className={filter === `category:${category}` ? 'is-active' : ''}
              onClick={() => setFilterAndUrl(`category:${category}`)}
            >
              {CATEGORY_LABELS[category]}
              <span>{downloads.filter((item) => item.category === category).length}</span>
            </button>
          ))}
        </div>
        {error && (
          <p className="odm-error odm-page-error" role="alert">
            {error}
          </p>
        )}
        {actionError && (
          <p className="odm-error odm-page-error" role="alert">
            {actionError}
          </p>
        )}
        {loading ? (
          <div className="odm-empty">
            <Download size={24} />
            <strong>Loading downloads…</strong>
            <span>Reading the browser download history.</span>
          </div>
        ) : visible.length === 0 ? (
          <div className="odm-empty">
            <Download size={24} />
            <strong>
              {query || filter !== 'all' ? 'No downloads match this view' : 'No downloads yet'}
            </strong>
            <span>
              {query || filter !== 'all'
                ? 'Clear the search or choose another category.'
                : 'Add a URL or use the context menu on a link to begin.'}
            </span>
            {(query || filter !== 'all') && (
              <Button
                className="odm-secondary-button"
                onClick={() => {
                  setQuery('');
                  setFilterAndUrl('all');
                }}
              >
                Clear view
              </Button>
            )}
          </div>
        ) : (
          <DownloadTable
            items={visible}
            selectedIds={selectedIds}
            sortKey={sortKey}
            sortDirection={sortDirection}
            onSort={handleSort}
            onSelect={(id, isSelected) =>
              setSelectedIds((current) => {
                return toggleSelection(current, id, isSelected);
              })
            }
            onSelectAll={(isSelected) =>
              setSelectedIds(isSelected ? new Set(visible.map((item) => item.id)) : new Set())
            }
            onAction={(actionName, id) => void runAction(actionName, id)}
            onDetails={setPropertiesItem}
            onContextMenu={handleContextMenu}
          />
        )}
        <footer className="odm-statusbar" aria-live="polite">
          <span>{downloads.length} total</span>
          <span>{activeCount} active</span>
          <span>{completedCount} completed</span>
          <span>{formatBytes(totalReceived)} received</span>
          <span>{activeSpeed > 0 ? `${formatSpeed(activeSpeed)} combined` : 'Speed —'}</span>
        </footer>
      </div>
      <AddUrlDialog
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSubmit={async (url, filename) => {
          await start(url, filename);
          await refresh();
        }}
      />
      <DownloadPropertiesDialog
        item={propertiesItem}
        onClose={() => setPropertiesItem(undefined)}
        onAction={(actionName, id) => void runAction(actionName, id)}
      />
      {contextMenu && (
        <div
          className="odm-context-menu"
          style={{ left: contextMenu.x, top: contextMenu.y }}
          onClick={(event) => event.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => {
              setPropertiesItem(contextMenu.item);
              setContextMenu(undefined);
            }}
          >
            Details
          </button>
          {contextMenu.item.status === 'complete' && (
            <>
              <button
                type="button"
                onClick={() => {
                  void runAction('open', contextMenu.item.id);
                  setContextMenu(undefined);
                }}
              >
                <FolderOpen size={14} /> Open file
              </button>
              <button
                type="button"
                onClick={() => {
                  void runAction('show', contextMenu.item.id);
                  setContextMenu(undefined);
                }}
              >
                Show in folder
              </button>
            </>
          )}
          <button
            type="button"
            className="is-danger"
            onClick={() => {
              void runAction('delete', contextMenu.item.id);
              setContextMenu(undefined);
            }}
          >
            <Trash2 size={14} /> Remove record
          </button>
        </div>
      )}
    </AppShell>
  );
}
