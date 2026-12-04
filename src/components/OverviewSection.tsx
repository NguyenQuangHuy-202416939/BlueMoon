import { useEffect, useState } from 'react';
import { adminAccountService } from '../services';
import type { AccountResponse, MeResponse } from '../types/account';
import { VAI_TRO_BADGES, VAI_TRO_LABELS } from '../constants/labels';
import { getErrorMessage } from '../utils/error';
import type { NavSection } from './Sidebar';

interface OverviewSectionProps {
  user: MeResponse;
  onNavigate: (section: NavSection) => void;
}

export function OverviewSection({ user, onNavigate }: OverviewSectionProps) {
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  useEffect(() => {
    if (user.vaiTro !== 'ADMIN') return;
    let active = true;
    setLoadingStats(true);
    setStatsError(null);

    adminAccountService
      .list()
      .then((data) => {
        if (active) setAccounts(data);
      })
      .catch((err) => {
        if (active) setStatsError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoadingStats(false);
      });

    return () => {
      active = false;
    };
  }, [user.vaiTro]);

  const activeCount = accounts.filter((a) => a.trangThai === 'HOAT_DONG').length;
  const lockedCount = accounts.filter((a) => a.trangThai === 'BI_KHOA').length;
  const mustChangePwdCount = accounts.filter((a) => a.batBuocDoiMatKhau).length;

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Chào mừng, {user.hoTen}
            </h2>
            <p className="text-sm text-slate-600 mt-1">
              Mã thành viên: <span className="font-medium text-slate-900">{user.maTV}</span> · Tên
              đăng nhập: <span className="font-medium text-slate-900">{user.tenDangNhap}</span>
            </p>
          </div>
          <span
            className={`inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold ${
              VAI_TRO_BADGES[user.vaiTro]
            }`}
          >
            {VAI_TRO_LABELS[user.vaiTro]}
          </span>
        </div>
      </div>

      {user.vaiTro === 'ADMIN' && (
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold uppercase tracking-wider text-slate-500">
              Thống kê tài khoản BQT
            </h3>
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="text-sm font-medium text-blue-700 hover:text-blue-800 cursor-pointer"
            >
              Đi tới quản lý tài khoản →
            </button>
          </div>

          {statsError && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
              {statsError}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard
              label="Tổng tài khoản"
              value={loadingStats ? '...' : String(accounts.length)}
              accent="text-slate-900"
            />
            <StatCard
              label="Đang hoạt động"
              value={loadingStats ? '...' : String(activeCount)}
              accent="text-green-700"
            />
            <StatCard
              label="Đang bị khóa"
              value={loadingStats ? '...' : String(lockedCount)}
              accent="text-red-700"
            />
            <StatCard
              label="Chờ đổi mật khẩu"
              value={loadingStats ? '...' : String(mustChangePwdCount)}
              accent="text-amber-700"
            />
          </div>
        </div>
      )}

      <div className="rounded-xl bg-white border border-slate-200 p-6 shadow-sm">
        <h3 className="text-base font-semibold text-slate-900">Truy cập nhanh</h3>
        <div className="mt-4 flex flex-wrap gap-3">
          {user.vaiTro === 'ADMIN' && (
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 transition-colors cursor-pointer"
            >
              Quản lý tài khoản BQT
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigate('profile')}
            className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
          >
            Xem thông tin &amp; Đổi mật khẩu
          </button>
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }: { label: string; value: string; accent: string }) {
  return (
    <div className="rounded-xl bg-white border border-slate-200 p-5 shadow-sm">
      <div className="text-xs font-medium text-slate-500">{label}</div>
      <div className={`mt-2 text-2xl font-bold ${accent}`}>{value}</div>
    </div>
  );
}
