import { useState, type ReactNode } from 'react';
import type { MeResponse } from '../types/account';
import { Sidebar, type NavSection } from './Sidebar';

interface DashboardLayoutProps {
  user: MeResponse;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onLogout: () => void;
  children: ReactNode;
}

const SECTION_TITLES: Record<NavSection, string> = {
  overview: 'Tổng quan hệ thống',
  accounts: 'Quản lý tài khoản Ban Quản trị',
  profile: 'Thông tin cá nhân & Đổi mật khẩu',
};

export function DashboardLayout({
  user,
  activeSection,
  onSelectSection,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-100 flex">
      <Sidebar
        user={user}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        onLogout={onLogout}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden rounded-lg border border-slate-300 px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              ☰
            </button>
            <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">
              {SECTION_TITLES[activeSection]}
            </h1>
          </div>

          <div className="text-sm text-slate-600 hidden sm:block">
            Xin chào, <span className="font-semibold text-slate-900">{user.hoTen}</span>
          </div>
        </header>

        {user.batBuocDoiMatKhau && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-amber-900">
              <span className="font-semibold">Yêu cầu bảo mật:</span> Bạn đang sử dụng mật khẩu tạm
              thời và cần đổi mật khẩu mới.
            </p>
            {activeSection !== 'profile' && (
              <button
                type="button"
                onClick={() => onSelectSection('profile')}
                className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-700 cursor-pointer"
              >
                Đổi mật khẩu ngay
              </button>
            )}
          </div>
        )}

        <main className="flex-1 p-4 sm:p-6 max-w-7xl w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
