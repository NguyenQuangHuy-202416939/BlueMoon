import type { MeResponse } from '../types/account';
import { VAI_TRO_LABELS } from '../constants/labels';

export type NavSection = 'overview' | 'accounts' | 'profile';

interface SidebarProps {
  user: MeResponse;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onLogout: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavItem {
  id: NavSection;
  label: string;
  adminOnly?: boolean;
  icon: string;
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Tổng quan', icon: '📊' },
  { id: 'accounts', label: 'Quản lý tài khoản BQT', adminOnly: true, icon: '👥' },
  { id: 'profile', label: 'Cá nhân & Đổi mật khẩu', icon: '🔐' },
];

export function Sidebar({
  user,
  activeSection,
  onSelectSection,
  onLogout,
  mobileOpen,
  onCloseMobile,
}: SidebarProps) {
  const visibleItems = NAV_ITEMS.filter((item) => !item.adminOnly || user.vaiTro === 'ADMIN');

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/50 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 w-68 bg-slate-900 text-slate-100 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="px-6 py-5 border-b border-slate-800 flex items-center gap-3">
          <div className="h-10 w-10 rounded-xl bg-blue-600 flex items-center justify-center font-bold text-white shrink-0">
            BM
          </div>
          <div className="min-w-0">
            <div className="font-bold text-base tracking-tight text-white truncate">BlueMoon</div>
            <div className="text-xs text-slate-400 truncate">Quản lý chung cư</div>
          </div>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
          {visibleItems.map((item) => {
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectSection(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <span className="text-base leading-none">{item.icon}</span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-3">
          <div className="px-2">
            <div className="text-sm font-semibold text-white truncate">{user.hoTen}</div>
            <div className="text-xs text-slate-400 truncate">
              @{user.tenDangNhap} · {user.maTV}
            </div>
            <div className="mt-1 inline-block rounded bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-blue-300">
              {VAI_TRO_LABELS[user.vaiTro]}
            </div>
          </div>

          <button
            type="button"
            onClick={onLogout}
            className="w-full rounded-lg border border-slate-700 bg-slate-800/70 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-red-600/90 hover:border-red-500 hover:text-white transition-colors cursor-pointer"
          >
            Đăng xuất
          </button>
        </div>
      </aside>
    </>
  );
}
