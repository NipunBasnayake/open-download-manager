import {
  Archive,
  Download,
  FileImage,
  FileText,
  FolderClock,
  LayoutDashboard,
  Music,
  PackageOpen,
  Settings,
  Video,
} from 'lucide-react';
import { Link } from '@src/components/layout/link';
import { BRAND_LOGO_PATH } from '@src/constants';

const categories = [
  ['Compressed', 'category:archives', Archive],
  ['Documents', 'category:documents', FileText],
  ['Music', 'category:audio', Music],
  ['Video', 'category:videos', Video],
  ['Programs', 'category:software', PackageOpen],
  ['Images', 'category:images', FileImage],
  ['Other', 'category:other', FolderClock],
] as const;

export function AppShell({
  children,
  compact = false,
}: {
  children: React.ReactNode;
  compact?: boolean;
}) {
  return (
    <div className="odm-app-shell">
      {!compact && (
        <aside className="odm-sidebar">
          <div className="odm-brand">
            <span className="odm-brand-mark">
              <img src={BRAND_LOGO_PATH} alt="" />
            </span>
            <span>Open Download Manager</span>
          </div>
          <nav className="odm-sidebar-nav" aria-label="Download views">
            <p className="odm-sidebar-label">Library</p>
            <Link href="manager.html" icon={<LayoutDashboard size={15} />}>
              All Downloads
            </Link>
            <Link href="manager.html?filter=active" icon={<Download size={15} />}>
              In Progress
            </Link>
            <Link href="manager.html?filter=queued" icon={<FolderClock size={15} />}>
              Queued
            </Link>
            <Link href="manager.html?filter=complete" icon={<FolderClock size={15} />}>
              Completed
            </Link>
            <Link href="manager.html?filter=interrupted" icon={<PackageOpen size={15} />}>
              Failed
            </Link>
            <p className="odm-sidebar-label odm-sidebar-label-spaced">Categories</p>
            {categories.map(([label, filter, Icon]) => (
              <Link key={filter} href={`manager.html?filter=${filter}`} icon={<Icon size={15} />}>
                {label}
              </Link>
            ))}
            <p className="odm-sidebar-label odm-sidebar-label-spaced">Workspace</p>
            <Link href="manager.html?view=media" icon={<Video size={15} />}>
              Media &amp; originals
            </Link>
          </nav>
          <div className="odm-sidebar-footer">
            <Link href="options.html" icon={<Settings size={15} />}>
              Options
            </Link>
            <span>Local-first · MIT licensed</span>
          </div>
        </aside>
      )}
      <main className={compact ? 'odm-main odm-main-compact' : 'odm-main'}>{children}</main>
    </div>
  );
}
