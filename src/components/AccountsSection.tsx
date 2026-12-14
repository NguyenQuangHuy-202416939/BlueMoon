import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { adminAccountService } from '../services';
import type { AccountResponse, VaiTro } from '../types/account';
import {
  TRANG_THAI_BADGES,
  TRANG_THAI_LABELS,
  VAI_TRO_BADGES,
  VAI_TRO_LABELS,
  getAvatarToneClass,
} from '../constants/labels';
import { getErrorMessage } from '../utils/error';
import {
  AccountDetailModal,
  CreateAccountModal,
  TempPasswordModal,
} from './modals/AccountModals';
import { ConfirmModal } from './ui/ConfirmModal';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface AccountsSectionProps {
  currentUsername: string;
  refreshKey?: number;
  onAccountMutated?: () => void;
}

type StatusFilter = 'ALL' | 'HOAT_DONG' | 'BI_KHOA' | 'CHO_DOI_MK';

const ALL_ROLES: VaiTro[] = ['ADMIN', 'TRUONG_BQT', 'KE_TOAN', 'QUAN_LY_DAN_CU'];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'BM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function AccountsSection({
  currentUsername,
  refreshKey = 0,
  onAccountMutated,
}: AccountsSectionProps) {
  const toast = useToast();
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerImgError, setBannerImgError] = useState(false);

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<VaiTro | 'ALL'>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [detailAccount, setDetailAccount] = useState<AccountResponse | null>(null);
  const [confirmAction, setConfirmAction] = useState<{
    type: 'lock' | 'reset';
    account: AccountResponse;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const [tempPasswordInfo, setTempPasswordInfo] = useState<{
    title: string;
    username: string;
    password: string;
  } | null>(null);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminAccountService.list();
      setAccounts(data);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts, refreshKey]);

  async function handleConfirmExecute() {
    if (!confirmAction) return;
    const { type, account } = confirmAction;
    setConfirmLoading(true);
    setError(null);

    try {
      if (type === 'lock') {
        const willLock = account.trangThai === 'HOAT_DONG';
        const updated = await adminAccountService.setLocked(account.maTV, { khoa: willLock });
        setAccounts((prev) => prev.map((item) => (item.maTV === account.maTV ? updated : item)));
        toast.success(
          willLock
            ? `Đã khóa tài khoản ${account.hoTen} (${account.maTV})`
            : `Đã mở khóa tài khoản ${account.hoTen} (${account.maTV})`,
        );
        onAccountMutated?.();
      } else {
        const res = await adminAccountService.resetPassword(account.maTV);
        setTempPasswordInfo({
          title: `Đã đặt lại mật khẩu cho ${account.hoTen}`,
          username: account.tenDangNhap,
          password: res.matKhauTamThoi,
        });
        toast.success(`Đã cấp mật khẩu tạm thời mới cho ${account.maTV}`);
        await loadAccounts();
        onAccountMutated?.();
      }
      setConfirmAction(null);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setConfirmLoading(false);
    }
  }

  const totalCount = accounts.length;
  const activeCount = accounts.filter((a) => a.trangThai === 'HOAT_DONG').length;
  const lockedCount = accounts.filter((a) => a.trangThai === 'BI_KHOA').length;
  const mustChangePwdCount = accounts.filter((a) => a.batBuocDoiMatKhau).length;

  const filteredAccounts = accounts.filter((acc) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      acc.maTV.toLowerCase().includes(q) ||
      acc.tenDangNhap.toLowerCase().includes(q) ||
      acc.hoTen.toLowerCase().includes(q) ||
      (acc.email?.toLowerCase().includes(q) ?? false) ||
      (acc.soDienThoai?.toLowerCase().includes(q) ?? false);

    const matchesRole = roleFilter === 'ALL' || acc.vaiTro === roleFilter;

    const matchesStatus =
      statusFilter === 'ALL'
        ? true
        : statusFilter === 'CHO_DOI_MK'
          ? acc.batBuocDoiMatKhau
          : acc.trangThai === statusFilter;

    return matchesSearch && matchesRole && matchesStatus;
  });

  const hasActiveFilter = search.trim() !== '' || roleFilter !== 'ALL' || statusFilter !== 'ALL';

  function resetFilters() {
    setSearch('');
    setRoleFilter('ALL');
    setStatusFilter('ALL');
  }

  return (
    <div className="space-y-6">
      {/* Header Banner with Emerald Base + Condominium Management Office Photo */}
      <section className="rounded-2xl bg-[#092E2F] border border-[#092E2F] p-6 sm:p-7 text-white relative overflow-hidden">
        {!bannerImgError && (
          <img
            src="/images/banner-accounts.jpg"
            alt=""
            aria-hidden="true"
            onError={() => setBannerImgError(true)}
            className="pointer-events-none absolute inset-y-0 right-0 h-full w-full lg:w-[68%] object-cover object-center"
          />
        )}

        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0"
          style={{
            background:
              'linear-gradient(90deg, #092E2F 32%, rgba(9, 46, 47, 0.94) 44%, rgba(9, 46, 47, 0.32) 64%, rgba(9, 46, 47, 0.04) 100%)',
          }}
        />

        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white">
                Quản lý tài khoản Ban Quản trị
              </h2>
              <span className="inline-flex items-center rounded-full border border-[#C9A25B]/50 bg-[#C9A25B]/20 backdrop-blur-sm px-3 py-0.5 font-mono text-xs font-semibold text-[#F4DDA9]">
                {filteredAccounts.length} / {totalCount} tài khoản
              </span>
            </div>
            <p className="text-xs sm:text-sm text-white/80 max-w-2xl">
              Cấp tài khoản thành viên Ban Quản trị, theo dõi trạng thái hoạt động, khóa/mở khóa và
              đặt lại mật khẩu tạm thời.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadAccounts()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white disabled:opacity-60 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
            >
              <svg
                className={`h-4 w-4 transition-transform duration-500 ${loading ? 'animate-spin' : ''}`}
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                />
              </svg>
              Làm mới
            </button>

            <button
              type="button"
              onClick={() => setCreateOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A25B] hover:bg-[#D4B06A] px-4 py-2 text-xs sm:text-sm font-bold text-[#092E2F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
            >
              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
              </svg>
              Tạo tài khoản
            </button>
          </div>
        </div>
      </section>

      {/* 4 Tinted Stat Cards computed from real API data */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <TintedStatCard
          label="Tổng thành viên"
          value={totalCount}
          loading={loading}
          cardClass="bg-[#EDF2F0] border-[#C8DAD4]"
          iconBgClass="bg-[#DCE7E3] text-[#0B3B3C]"
          valueClass="text-[#092E2F]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
              />
            </svg>
          }
        />

        <TintedStatCard
          label="Đang hoạt động"
          value={activeCount}
          loading={loading}
          cardClass="bg-[#E6F4EE] border-[#B3DEC9]"
          iconBgClass="bg-[#CFEAD9] text-[#0B5A48]"
          valueClass="text-[#0B5A48]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          }
        />

        <TintedStatCard
          label="Đang bị khóa"
          value={lockedCount}
          loading={loading}
          cardClass="bg-[#FBECEF] border-[#F1C4CC]"
          iconBgClass="bg-[#F5D6DC] text-[#BE314F]"
          valueClass="text-[#BE314F]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
              />
            </svg>
          }
        />

        <TintedStatCard
          label="Chờ đổi MK"
          value={mustChangePwdCount}
          loading={loading}
          cardClass="bg-[#FDF4E3] border-[#F2D69E]"
          iconBgClass="bg-[#F7E4BA] text-[#8F6820]"
          valueClass="text-[#8F6820]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
              />
            </svg>
          }
        />
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FBECEF] border border-[#F1C4CC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm font-medium text-[#BE314F]">{error}</p>
          <button
            type="button"
            onClick={() => void loadAccounts()}
            className="rounded-full bg-[#BE314F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A32641] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Layered Table Container: Warm Sand Toolbar + Dark Emerald Thead + Zebra Striping */}
      <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
        {/* Warm Sand Filter Toolbar */}
        <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative w-full sm:w-72">
              <svg
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[#78716C]"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                />
              </svg>
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Tìm mã BQT, tên, @username, SĐT..."
                className="w-full rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] pl-9 pr-8 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15 transition-colors"
              />
              {search && (
                <button
                  type="button"
                  onClick={() => setSearch('')}
                  aria-label="Xóa từ khóa"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value as VaiTro | 'ALL')}
              aria-label="Lọc theo vai trò"
              className="rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#44403C] focus:bg-white focus:border-[#0B3B3C] focus:outline-none transition-colors"
            >
              <option value="ALL">Tất cả vai trò</option>
              {ALL_ROLES.map((r) => (
                <option key={r} value={r}>
                  {VAI_TRO_LABELS[r]}
                </option>
              ))}
            </select>
          </div>

          {/* Status Pill Filters */}
          <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1 self-start xl:self-auto">
            {(
              [
                { id: 'ALL', label: 'Tất cả', count: totalCount },
                { id: 'HOAT_DONG', label: 'Hoạt động', count: activeCount },
                { id: 'BI_KHOA', label: 'Bị khóa', count: lockedCount },
                { id: 'CHO_DOI_MK', label: 'Chờ đổi MK', count: mustChangePwdCount },
              ] as const
            ).map((pill) => {
              const active = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs cursor-pointer transition-all duration-200 ease-out active:scale-[0.97] ${
                    active
                      ? 'bg-[#0B3B3C] text-white font-semibold shadow-sm'
                      : 'text-[#44403C] hover:text-[#092E2F] hover:bg-[#FCFBF8]/60 font-medium'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span className="font-mono text-[11px] opacity-85">{pill.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full divide-y divide-[#E2DACB] text-sm">
            <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
              <tr>
                <th className="px-4 py-3.5">Thành viên</th>
                <th className="px-3 py-3.5">Mã BQT</th>
                <th className="px-3 py-3.5">Tài khoản</th>
                <th className="px-3 py-3.5">Vai trò</th>
                <th className="px-3 py-3.5">Trạng thái</th>
                <th className="px-3 py-3.5 hidden lg:table-cell">Ngày tạo</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {loading ? (
                <TableSkeletonRows rows={6} cols={7} />
              ) : filteredAccounts.length === 0 ? (
                <tr className="bg-[#FCFBF8]">
                  <td colSpan={7} className="px-6 py-8">
                    <EmptyState
                      title={
                        hasActiveFilter
                          ? 'Không tìm thấy tài khoản phù hợp'
                          : 'Chưa có tài khoản Ban Quản trị'
                      }
                      description={
                        hasActiveFilter
                          ? 'Thử thay đổi từ khóa tìm kiếm, vai trò hoặc trạng thái lọc.'
                          : 'Bắt đầu bằng cách tạo tài khoản Ban Quản trị đầu tiên cho hệ thống.'
                      }
                      action={
                        hasActiveFilter ? (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="rounded-full border border-[#D8CFC0] bg-white px-4 py-1.5 text-xs font-semibold text-[#0B3B3C] hover:bg-[#F2EDE4] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                          >
                            Xóa bộ lọc
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => setCreateOpen(true)}
                            className="rounded-full bg-[#0B3B3C] px-4 py-2 text-xs font-semibold text-white hover:bg-[#124E4F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                          >
                            + Tạo tài khoản
                          </button>
                        )
                      }
                    />
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const isSelf = acc.tenDangNhap === currentUsername;
                  const isLocked = acc.trangThai === 'BI_KHOA';

                  return (
                    <tr
                      key={acc.maTV}
                      className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                    >
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3 min-w-[185px]">
                          <div
                            className={`h-9 w-9 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${getAvatarToneClass(
                              acc.maTV,
                            )}`}
                          >
                            {getInitials(acc.hoTen)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#1C1917] flex items-center gap-1.5">
                              <span className="truncate">{acc.hoTen}</span>
                              {isSelf && (
                                <span className="rounded-full bg-[#0B3B3C]/10 border border-[#0B3B3C]/20 px-2 py-0.5 text-[10px] font-semibold text-[#0B3B3C] shrink-0">
                                  Bạn
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#78716C] truncate max-w-[230px]">
                              {acc.email || '—'}
                              {acc.soDienThoai ? (
                                <span className="font-mono"> · {acc.soDienThoai}</span>
                              ) : null}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-3 py-3 font-mono text-xs font-semibold text-[#0B3B3C] whitespace-nowrap">
                        {acc.maTV}
                      </td>

                      <td className="px-3 py-3 font-mono text-xs text-[#44403C] whitespace-nowrap">
                        @{acc.tenDangNhap}
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            VAI_TRO_BADGES[acc.vaiTro]
                          }`}
                        >
                          {VAI_TRO_LABELS[acc.vaiTro]}
                        </span>
                      </td>

                      <td className="px-3 py-3 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              TRANG_THAI_BADGES[acc.trangThai]
                            }`}
                          >
                            {TRANG_THAI_LABELS[acc.trangThai]}
                          </span>
                          {acc.batBuocDoiMatKhau && (
                            <span className="text-[11px] font-medium text-[#8F6820]">
                              Chờ đổi mật khẩu
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3 font-mono text-xs text-[#57534E] whitespace-nowrap hidden lg:table-cell">
                        {formatDate(acc.ngayTao)}
                      </td>

                      {/* Compact Action Icon Buttons (fits 1366px without horizontal overflow) */}
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            title="Xem chi tiết"
                            aria-label={`Xem chi tiết ${acc.hoTen}`}
                            onClick={() => setDetailAccount(acc)}
                            className="h-8 w-8 rounded-lg border border-[#D8CFC0] bg-white text-[#44403C] hover:bg-[#0B3B3C] hover:text-white hover:border-[#0B3B3C] inline-flex items-center justify-center cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                              />
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                              />
                            </svg>
                          </button>

                          <button
                            type="button"
                            disabled={isSelf || confirmLoading}
                            title={
                              isSelf
                                ? 'Không thể tự khóa tài khoản của mình'
                                : isLocked
                                  ? 'Mở khóa tài khoản'
                                  : 'Khóa tài khoản'
                            }
                            aria-label={isLocked ? `Mở khóa ${acc.hoTen}` : `Khóa ${acc.hoTen}`}
                            onClick={() => setConfirmAction({ type: 'lock', account: acc })}
                            className={`h-8 w-8 rounded-lg border inline-flex items-center justify-center cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] disabled:opacity-35 disabled:pointer-events-none ${
                              isLocked
                                ? 'border-[#B3DEC9] bg-[#E6F4EE] text-[#0B5A48] hover:bg-[#0B5A48] hover:text-white'
                                : 'border-[#F1C4CC] bg-[#FBECEF] text-[#BE314F] hover:bg-[#BE314F] hover:text-white'
                            }`}
                          >
                            {isLocked ? (
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M13.5 10.5V6.75a4.5 4.5 0 119 0v3.75M3.75 21.75h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H3.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                                />
                              </svg>
                            ) : (
                              <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
                                />
                              </svg>
                            )}
                          </button>

                          <button
                            type="button"
                            disabled={isSelf || confirmLoading}
                            title={
                              isSelf
                                ? 'Hãy dùng chức năng Đổi mật khẩu cho chính mình'
                                : 'Đặt lại mật khẩu tạm thời'
                            }
                            aria-label={`Đặt lại mật khẩu cho ${acc.hoTen}`}
                            onClick={() => setConfirmAction({ type: 'reset', account: acc })}
                            className="h-8 w-8 rounded-lg border border-[#F2D69E] bg-[#FDF4E3] text-[#8F6820] hover:bg-[#C9A25B] hover:text-[#092E2F] hover:border-[#C9A25B] inline-flex items-center justify-center cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] disabled:opacity-35 disabled:pointer-events-none"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
                              />
                            </svg>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {createOpen && (
        <CreateAccountModal
          onClose={() => setCreateOpen(false)}
          onCreated={(created) => {
            setCreateOpen(false);
            setAccounts((prev) => [...prev, created.account]);
            setTempPasswordInfo({
              title: `Đã tạo tài khoản ${created.account.hoTen} (${created.account.maTV})`,
              username: created.account.tenDangNhap,
              password: created.matKhauTamThoi,
            });
            onAccountMutated?.();
          }}
        />
      )}

      {detailAccount && (
        <AccountDetailModal account={detailAccount} onClose={() => setDetailAccount(null)} />
      )}

      <ConfirmModal
        open={confirmAction !== null}
        variant={
          confirmAction?.type === 'lock' && confirmAction.account.trangThai === 'HOAT_DONG'
            ? 'danger'
            : confirmAction?.type === 'reset'
              ? 'warning'
              : 'primary'
        }
        title={
          confirmAction?.type === 'lock'
            ? confirmAction.account.trangThai === 'HOAT_DONG'
              ? `Khóa tài khoản ${confirmAction.account.hoTen}?`
              : `Mở khóa tài khoản ${confirmAction.account.hoTen}?`
            : `Đặt lại mật khẩu cho ${confirmAction?.account.hoTen ?? ''}?`
        }
        description={
          confirmAction?.type === 'lock'
            ? confirmAction.account.trangThai === 'HOAT_DONG'
              ? `Tài khoản @${confirmAction.account.tenDangNhap} (${confirmAction.account.maTV}) sẽ không thể đăng nhập hoặc tiếp tục sử dụng phiên hiện tại.`
              : `Tài khoản @${confirmAction.account.tenDangNhap} (${confirmAction.account.maTV}) sẽ được khôi phục quyền đăng nhập hệ thống.`
            : `Hệ thống sẽ sinh mật khẩu tạm thời mới 12 ký tự cho @${confirmAction?.account.tenDangNhap ?? ''} và bắt buộc đổi mật khẩu ở lần đăng nhập tiếp theo.`
        }
        confirmLabel={
          confirmAction?.type === 'lock'
            ? confirmAction.account.trangThai === 'HOAT_DONG'
              ? 'Khóa tài khoản'
              : 'Mở khóa'
            : 'Đặt lại mật khẩu'
        }
        loading={confirmLoading}
        onConfirm={() => void handleConfirmExecute()}
        onCancel={() => {
          if (!confirmLoading) setConfirmAction(null);
        }}
      />

      {tempPasswordInfo && (
        <TempPasswordModal
          title={tempPasswordInfo.title}
          username={tempPasswordInfo.username}
          password={tempPasswordInfo.password}
          onClose={() => setTempPasswordInfo(null)}
        />
      )}
    </div>
  );
}

function TintedStatCard({
  label,
  value,
  loading,
  cardClass,
  iconBgClass,
  valueClass,
  icon,
}: {
  label: string;
  value: number;
  loading: boolean;
  cardClass: string;
  iconBgClass: string;
  valueClass: string;
  icon: ReactNode;
}) {
  return (
    <div
      className={`rounded-2xl border p-4 sm:p-5 flex items-center justify-between gap-3 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm ${cardClass}`}
    >
      <div className="min-w-0">
        <div className="text-xs font-semibold text-[#57534E] truncate">{label}</div>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-12" />
        ) : (
          <div className={`mt-1.5 font-mono text-2xl sm:text-3xl font-bold ${valueClass}`}>
            {value}
          </div>
        )}
      </div>
      <div className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 ${iconBgClass}`}>
        {icon}
      </div>
    </div>
  );
}
