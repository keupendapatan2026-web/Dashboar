import {
  Activity,
  FilePlus2,
  LayoutDashboard,
  LogOut,
  Settings,
  X,
} from 'lucide-react';
import type { AuthUser, PageId } from '../types/claim';
import { canAccessPage, getRolePolicy } from '../utils/rbac';

interface SidebarProps {
  activePage: PageId;
  onNavigate: (page: PageId) => void;
  totalCount: number;
  currentUser: AuthUser;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: PageId; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'input', label: 'Input Data', icon: FilePlus2 },
  { id: 'settings', label: 'Setting', icon: Settings },
];

export function Sidebar({
  activePage,
  onNavigate,
  totalCount,
  currentUser,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const allowedNavItems = NAV_ITEMS.filter((item) =>
    canAccessPage(currentUser.role, item.id)
  );
  const roleLabel = getRolePolicy(currentUser.role).label;

  const handleNav = (id: PageId) => {
    onNavigate(id);
    onCloseMobile();
  };

  const navContent = (
    <div className="flex flex-col h-full bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800">
      <div className="px-5 py-5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-blue-600 flex items-center justify-center text-white shrink-0">
            <Activity className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <p className="text-sm font-bold text-slate-900 dark:text-white truncate">
              RSUD dr. H. Jusuf SK
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 truncate">
              Keuangan &amp; Klaim BLUD
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Tutup Menu"
          className="lg:hidden p-1.5 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Menu Utama">
        {allowedNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNav(item.id)}
              className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                isActive
                  ? 'bg-blue-50 dark:bg-blue-950/70 text-blue-700 dark:text-blue-300 font-semibold'
                  : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800/70 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Icon
                className={`w-4 h-4 shrink-0 ${
                  isActive
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-400 dark:text-slate-500'
                }`}
              />
              <span>{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="px-4 py-4 border-t border-slate-200 dark:border-slate-800 text-xs space-y-3">
        <div className="space-y-0.5">
          <p className="font-bold text-slate-800 dark:text-slate-100 truncate">
            {currentUser.name}
          </p>
          <p className="text-[11px] font-medium text-blue-600 dark:text-blue-400 truncate">
            {roleLabel}
          </p>
          <p className="text-[11px] font-mono text-slate-400 dark:text-slate-500 truncate">
            {currentUser.email}
          </p>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 text-slate-500 dark:text-slate-400">
          <span className="tabular-nums font-mono text-[11px]">
            {totalCount} transaksi
          </span>
          <button
            type="button"
            onClick={() => {
              onCloseMobile();
              onLogout();
            }}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition-colors whitespace-nowrap"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block w-64 shrink-0 no-print">
        <div className="sticky top-0 h-screen">{navContent}</div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={onCloseMobile}
          />
          <div className="relative w-64 max-w-[80vw] h-full shadow-xl">
            {navContent}
          </div>
        </div>
      )}
    </>
  );
}
