import { Download, FolderClock, LayoutDashboard, Settings, SlidersHorizontal } from 'lucide-react';
import { Link } from '@src/components/layout/link';
import { Video } from 'lucide-react';

export function AppShell({
  children,
  compact = false,
}: {
  children: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
      <aside
        className={
          compact
            ? 'hidden'
            : 'fixed inset-y-0 left-0 hidden w-60 border-r border-slate-200 bg-white px-4 py-5 dark:border-slate-800 dark:bg-slate-950 lg:block'
        }
      >
        <div className="flex items-center gap-2 px-2">
          <div className="rounded-lg bg-cyan-500 p-2 text-white">
            <Download size={17} />
          </div>
          <span className="font-semibold tracking-tight">Open Download Manager</span>
        </div>
        <nav className="mt-9 space-y-1">
          <Link href="manager.html" icon={<LayoutDashboard size={16} />}>
            Overview
          </Link>
          <Link href="manager.html?filter=active" icon={<SlidersHorizontal size={16} />}>
            Active
          </Link>
          <Link href="manager.html?filter=complete" icon={<FolderClock size={16} />}>
            History
          </Link>
          <Link href="manager.html?view=media" icon={<Video size={16} />}>
            Media workspace
          </Link>
          <Link href="options.html" icon={<Settings size={16} />}>
            Settings
          </Link>
        </nav>
        <div className="absolute bottom-5 left-6 right-6 text-xs text-slate-400">
          Local-first Â· MIT licensed
        </div>
      </aside>
      <main className={compact ? '' : 'lg:pl-60'}>{children}</main>
    </div>
  );
}
