import { useState, type ReactNode } from 'react';
import type { MeResponse } from '../types/account';
import { VAI_TRO_BADGES, VAI_TRO_LABELS } from '../constants/labels';
import { Sidebar, type NavSection } from './Sidebar';

interface DashboardLayoutProps {
  user: MeResponse;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onLogout: () => void;
  children: ReactNode;
}

const SECTION_META: Record<NavSection, { title: string; subtitle: string }> = {
  overview: {
    title: 'Tổng quan hệ thống',
    subtitle: 'Theo dõi nhanh trạng thái vận hành & tài khoản Ban Quản trị',
  },
  accounts: {
    title: 'Quản lý tài khoản BQT',
    subtitle: 'Cấp mới, phân quyền, khóa/mở khóa và đặt lại mật khẩu thành viên',
  },
  profile: {
    title: 'Hồ sơ cá nhân & Bảo mật',
    subtitle: 'Xem thông tin tài khoản và cập nhật mật khẩu đăng nhập',
  },
};

export function DashboardLayout({
  user,
  activeSection,
  onSelectSection,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const meta = SECTION_META[activeSection];

  return (
    <div className="min-h-screen bg-[#F8FAFC] flex">
      <Sidebar
        user={user}
        activeSection={activeSection}
        onSelectSection={onSelectSection}
        onLogout={onLogout}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 h-16 bg-white/95 backdrop-blur border-b border-slate-200/90 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Mở menu điều hướng"
              className="lg:hidden rounded-lg border border-slate-200 bg-white p-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              </svg>
            </button>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate leading-tight">
                {meta.title}
              </h1>
              <p className="text-xs text-slate-500 truncate hidden sm:block">{meta.subtitle}</p>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <span
              className={`hidden md:inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                VAI_TRO_BADGES[user.vaiTro]
              }`}
            >
              {VAI_TRO_LABELS[user.vaiTro]}
            </span>
            <div className="text-right hidden sm:block">
              <div className="text-xs font-semibold text-slate-800">{user.hoTen}</div>
              <div className="text-[11px] text-slate-500">@{user.tenDangNhap}</div>
            </div>
          </div>
        </header>

        {user.batBuocDoiMatKhau && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-amber-900">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-amber-200 text-amber-800 text-xs font-bold">
                !
              </span>
              <span>
                <span className="font-semibold">Yêu cầu đổi mật khẩu:</span> Bạn đang dùng mật khẩu
                tạm thời. Vui lòng cập nhật mật khẩu mới để bảo vệ tài khoản.
              </span>
            </div>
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

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1440px] w-full mx-auto">{children}</main>
      </div>
    </div>
  );
}
