import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { MeResponse, VaiTro } from '../types/account';
import { VAI_TRO_BADGES, VAI_TRO_LABELS, getAvatarToneClass } from '../constants/labels';
import { BlueMoonLogo } from './ui/BlueMoonLogo';

export type NavSection =
  | 'overview'
  | 'accounts'
  | 'resident-accounts'
  | 'apartments'
  | 'residents'
  | 'temporary-residences'
  | 'vehicles'
  | 'fees'
  | 'payments'
  | 'statistics'
  | 'portal-overview'
  | 'portal-household'
  | 'portal-bills'
  | 'portal-payments'
  | 'profile';

interface DashboardLayoutProps {
  user: MeResponse;
  activeSection: NavSection;
  onSelectSection: (section: NavSection) => void;
  onOpenCreateAccount: () => void;
  onLogout: () => void;
  children: ReactNode;
}

interface NavItem {
  id: NavSection;
  label: string;
  roles?: VaiTro[];
}

const NAV_ITEMS: NavItem[] = [
  { id: 'overview', label: 'Tổng quan', roles: ['ADMIN', 'TRUONG_BQT', 'KE_TOAN', 'QUAN_LY_DAN_CU'] },
  { id: 'accounts', label: 'Tài khoản BQT', roles: ['ADMIN'] },
  {
    id: 'resident-accounts',
    label: 'Tài khoản cư dân',
    roles: ['ADMIN', 'QUAN_LY_DAN_CU', 'TRUONG_BQT'],
  },
  { id: 'apartments', label: 'Căn hộ', roles: ['QUAN_LY_DAN_CU', 'TRUONG_BQT'] },
  { id: 'residents', label: 'Cư dân & Biến động', roles: ['QUAN_LY_DAN_CU', 'TRUONG_BQT'] },
  {
    id: 'temporary-residences',
    label: 'Tạm trú / Tạm vắng',
    roles: ['QUAN_LY_DAN_CU', 'TRUONG_BQT'],
  },
  { id: 'vehicles', label: 'Phương tiện', roles: ['QUAN_LY_DAN_CU', 'TRUONG_BQT'] },
  { id: 'fees', label: 'Khoản thu & Thông báo', roles: ['KE_TOAN', 'TRUONG_BQT'] },
  { id: 'payments', label: 'Thu tiền & Công nợ', roles: ['KE_TOAN', 'TRUONG_BQT'] },
  { id: 'statistics', label: 'Thống kê', roles: ['KE_TOAN', 'TRUONG_BQT'] },
  { id: 'portal-overview', label: 'Tổng quan căn hộ', roles: ['CU_DAN'] },
  { id: 'portal-household', label: 'Thành viên & Xe', roles: ['CU_DAN'] },
  { id: 'portal-bills', label: 'Hóa đơn & Công nợ', roles: ['CU_DAN'] },
  { id: 'portal-payments', label: 'Phiếu thu & Đóng góp', roles: ['CU_DAN'] },
  { id: 'profile', label: 'Hồ sơ & Bảo mật' },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'BM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function DashboardLayout({
  user,
  activeSection,
  onSelectSection,
  onOpenCreateAccount,
  onLogout,
  children,
}: DashboardLayoutProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const isAdmin = user.vaiTro === 'ADMIN';
  const visibleItems = NAV_ITEMS.filter(
    (item) => !item.roles || item.roles.includes(user.vaiTro),
  );

  useEffect(() => {
    function handleScroll() {
      setScrolled(window.scrollY > 8);
    }
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!menuOpen) return;

    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setMenuOpen(false);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [menuOpen]);

  return (
    <div className="min-h-screen bg-architectural text-[#1C1917] flex flex-col">
      {/* Top Floating Navbar — Deep Emerald #092E2F */}
      <header
        className={`sticky top-0 z-30 bg-[#092E2F]/95 backdrop-blur-md border-b border-[#C9A25B]/30 transition-all duration-200 ${
          scrolled ? 'shadow-[0_10px_30px_rgba(9,46,47,0.22)]' : ''
        }`}
      >
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 h-[72px] flex items-center justify-between gap-4">
          {/* Left: Brand */}
          <button
            type="button"
            onClick={() =>
              onSelectSection(user.vaiTro === 'CU_DAN' ? 'portal-overview' : 'overview')
            }
            className="text-left shrink-0 cursor-pointer group transition-all duration-200 ease-out hover:-translate-y-0.5 active:scale-[0.97]"
          >
            <BlueMoonLogo size="md" theme="dark" />
          </button>

          {/* Center: Glass Pill Navigation (Desktop) */}
          <nav
            aria-label="Điều hướng chính"
            className="hidden xl:flex items-center gap-0.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 p-1 overflow-x-auto"
          >
            {visibleItems.map((item) => {
              const active = activeSection === item.id;
              const locked = user.batBuocDoiMatKhau && item.id !== 'profile';
              const compact = visibleItems.length > 6;
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={locked}
                  title={
                    locked
                      ? 'Vui lòng đổi mật khẩu tạm thời trước khi sử dụng hệ thống'
                      : undefined
                  }
                  onClick={() => onSelectSection(item.id)}
                  className={`rounded-full ${
                    compact ? 'px-3 py-1.5 text-[13px]' : 'px-4 py-1.5 text-sm'
                  } whitespace-nowrap transition-all duration-200 ease-out active:scale-[0.97] ${
                    locked
                      ? 'text-[#F3EFE6]/35 cursor-not-allowed'
                      : active
                        ? 'bg-[#C9A25B] text-[#092E2F] font-bold shadow-sm cursor-pointer'
                        : 'text-[#F3EFE6]/85 hover:text-white hover:bg-white/10 font-medium cursor-pointer'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Right: + Thêm BQT & User Dark-Glass Chip */}
          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {isAdmin && !user.batBuocDoiMatKhau && (
              <button
                type="button"
                onClick={onOpenCreateAccount}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A25B] hover:bg-[#D4B06A] px-3.5 sm:px-4 py-2 text-xs sm:text-sm font-bold text-[#092E2F] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] cursor-pointer"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                <span>Thêm BQT</span>
              </button>
            )}

            <div className="relative" ref={dropdownRef}>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-haspopup="menu"
                className="flex items-center gap-2.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/15 pl-1.5 pr-3 py-1 text-white transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] cursor-pointer"
              >
                <div
                  className={`h-8 w-8 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${getAvatarToneClass(
                    user.maTV,
                  )}`}
                >
                  {getInitials(user.hoTen)}
                </div>
                <div className="hidden sm:block text-left max-w-[150px]">
                  <div className="text-xs font-semibold text-white truncate leading-tight">
                    {user.hoTen}
                  </div>
                  <div className="font-mono text-[10px] text-[#E8CF98]/85 truncate leading-tight">
                    {user.vaiTro === 'CU_DAN' && user.soCanHo
                      ? `Phòng ${user.soCanHo}`
                      : user.maTV}
                  </div>
                </div>
                <svg
                  className={`h-3.5 w-3.5 text-[#F3EFE6]/75 transition-transform duration-200 ${
                    menuOpen ? 'rotate-180' : ''
                  }`}
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                </svg>
              </button>

              {menuOpen && (
                <div
                  role="menu"
                  className="animate-modal-in origin-top-right absolute right-0 mt-2 w-64 rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] shadow-xl py-2 z-50"
                >
                  <div className="px-4 py-2.5 border-b border-[#E5E0D8] space-y-1">
                    <div className="text-sm font-semibold text-[#1C1917] truncate">
                      {user.hoTen}
                    </div>
                    <div className="font-mono text-xs text-[#78716C] truncate">
                      @{user.tenDangNhap} · {user.maTV}
                    </div>
                    <div className="pt-1">
                      <span
                        className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          VAI_TRO_BADGES[user.vaiTro]
                        }`}
                      >
                        {VAI_TRO_LABELS[user.vaiTro]}
                      </span>
                    </div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onSelectSection('profile');
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-[#44403C] hover:bg-[#F2EDE4] hover:text-[#0B3B3C] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <svg className="h-4 w-4 text-[#78716C]" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                        />
                      </svg>
                      Hồ sơ &amp; Đổi mật khẩu
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false);
                        onLogout();
                      }}
                      className="w-full px-4 py-2 text-left text-sm text-[#BE314F] hover:bg-[#FBECEF] flex items-center gap-2.5 cursor-pointer transition-colors"
                    >
                      <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"
                        />
                      </svg>
                      Đăng xuất
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Mobile & Tablet Pill Navigation */}
        <div className="xl:hidden border-t border-white/10 px-4 py-2 flex items-center gap-1.5 overflow-x-auto">
          {visibleItems.map((item) => {
            const active = activeSection === item.id;
            const locked = user.batBuocDoiMatKhau && item.id !== 'profile';
            return (
              <button
                key={item.id}
                type="button"
                disabled={locked}
                onClick={() => onSelectSection(item.id)}
                className={`rounded-full px-3.5 py-1 text-xs whitespace-nowrap transition-all duration-200 ease-out active:scale-[0.97] ${
                  locked
                    ? 'bg-white/5 border border-white/10 text-[#F3EFE6]/35 cursor-not-allowed'
                    : active
                      ? 'bg-[#C9A25B] text-[#092E2F] font-bold cursor-pointer'
                      : 'bg-white/10 border border-white/15 text-[#F3EFE6] font-medium cursor-pointer'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </header>

      {/* Security Banner when temporary password must be changed */}
      {user.batBuocDoiMatKhau && (
        <div className="bg-[#FDF4E3] border-b border-[#F2D69E]">
          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-sm text-[#8F6820]">
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#F2D69E] text-[#8F6820] text-xs font-bold">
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
                className="rounded-full bg-[#C9A25B] hover:bg-[#B88A38] px-3.5 py-1.5 text-xs font-bold text-[#092E2F] transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] cursor-pointer"
              >
                Đổi mật khẩu ngay
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
        {children}
      </main>
    </div>
  );
}
