import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { adminAccountService } from '../services';
import type { AccountResponse, CreateAccountRequest, VaiTro } from '../types/account';
import {
  TRANG_THAI_BADGES,
  TRANG_THAI_LABELS,
  VAI_TRO_BADGES,
  VAI_TRO_LABELS,
} from '../constants/labels';
import { getErrorMessage } from '../utils/error';

interface AccountsSectionProps {
  currentUsername: string;
}

const ALL_ROLES: VaiTro[] = ['ADMIN', 'TRUONG_BQT', 'KE_TOAN', 'QUAN_LY_DAN_CU'];

export function AccountsSection({ currentUsername }: AccountsSectionProps) {
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<VaiTro | 'ALL'>('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [tempPasswordInfo, setTempPasswordInfo] = useState<{
    title: string;
    username?: string;
    password: string;
  } | null>(null);
  const [actionBusyId, setActionBusyId] = useState<string | null>(null);

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await adminAccountService.list();
      setAccounts(data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccounts();
  }, [loadAccounts]);

  async function handleToggleLock(acc: AccountResponse) {
    const willLock = acc.trangThai === 'HOAT_DONG';
    setActionBusyId(acc.maTV);
    setError(null);
    try {
      const updated = await adminAccountService.setLocked(acc.maTV, { khoa: willLock });
      setAccounts((prev) => prev.map((item) => (item.maTV === acc.maTV ? updated : item)));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionBusyId(null);
    }
  }

  async function handleResetPassword(acc: AccountResponse) {
    setActionBusyId(acc.maTV);
    setError(null);
    try {
      const res = await adminAccountService.resetPassword(acc.maTV);
      setTempPasswordInfo({
        title: `Đã đặt lại mật khẩu cho ${acc.hoTen}`,
        username: acc.tenDangNhap,
        password: res.matKhauTamThoi,
      });
      await loadAccounts();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setActionBusyId(null);
    }
  }

  const filteredAccounts = accounts.filter((acc) => {
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      acc.maTV.toLowerCase().includes(q) ||
      acc.tenDangNhap.toLowerCase().includes(q) ||
      acc.hoTen.toLowerCase().includes(q) ||
      (acc.email?.toLowerCase().includes(q) ?? false);
    const matchesRole = roleFilter === 'ALL' || acc.vaiTro === roleFilter;
    return matchesSearch && matchesRole;
  });

  return (
    <div className="space-y-5">
      <div className="rounded-xl bg-white border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[240px]">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm theo mã TV, tên đăng nhập, họ tên..."
            className="w-full sm:w-72 rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none focus:ring-2 focus:ring-blue-600/20"
          />
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value as VaiTro | 'ALL')}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">Tất cả vai trò</option>
            {ALL_ROLES.map((r) => (
              <option key={r} value={r}>
                {VAI_TRO_LABELS[r]}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAccounts()}
            className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            Làm mới
          </button>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            + Tạo tài khoản
          </button>
        </div>
      </div>

      {error && (
        <div className="rounded-lg bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="rounded-xl bg-white border border-slate-200 shadow-sm overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-slate-200 text-sm">
            <thead className="bg-slate-50 text-left text-xs font-semibold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Mã TV</th>
                <th className="px-4 py-3">Tài khoản</th>
                <th className="px-4 py-3">Liên hệ</th>
                <th className="px-4 py-3">Vai trò</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-4 py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {loading ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Đang tải danh sách tài khoản...
                  </td>
                </tr>
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                    Không có tài khoản nào phù hợp.
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const isSelf = acc.tenDangNhap === currentUsername;
                  const isBusy = actionBusyId === acc.maTV;
                  const isLocked = acc.trangThai === 'BI_KHOA';

                  return (
                    <tr key={acc.maTV} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-700">
                        {acc.maTV}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {acc.hoTen}{' '}
                          {isSelf && (
                            <span className="ml-1 rounded bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium text-slate-600">
                              Bạn
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-slate-500">@{acc.tenDangNhap}</div>
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600">
                        <div>{acc.email || '—'}</div>
                        <div>{acc.soDienThoai || '—'}</div>
                      </td>
                      <td className="px-4 py-3">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            VAI_TRO_BADGES[acc.vaiTro]
                          }`}
                        >
                          {VAI_TRO_LABELS[acc.vaiTro]}
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex flex-col items-start gap-1">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              TRANG_THAI_BADGES[acc.trangThai]
                            }`}
                          >
                            {TRANG_THAI_LABELS[acc.trangThai]}
                          </span>
                          {acc.batBuocDoiMatKhau && (
                            <span className="text-[11px] text-amber-700 font-medium">
                              Chờ đổi mật khẩu
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap space-x-2">
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          title={isSelf ? 'Không thể tự khóa tài khoản của mình' : undefined}
                          onClick={() => void handleToggleLock(acc)}
                          className={`rounded-md px-2.5 py-1.5 text-xs font-semibold border transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            isLocked
                              ? 'border-green-300 bg-green-50 text-green-700 hover:bg-green-100'
                              : 'border-red-300 bg-red-50 text-red-700 hover:bg-red-100'
                          }`}
                        >
                          {isLocked ? 'Mở khóa' : 'Khóa'}
                        </button>
                        <button
                          type="button"
                          disabled={isSelf || isBusy}
                          title={
                            isSelf
                              ? 'Hãy dùng chức năng Đổi mật khẩu cho chính mình'
                              : undefined
                          }
                          onClick={() => void handleResetPassword(acc)}
                          className="rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          Đặt lại MK
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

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
          }}
        />
      )}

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

function CreateAccountModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (res: { account: AccountResponse; matKhauTamThoi: string }) => void;
}) {
  const [tenDangNhap, setTenDangNhap] = useState('');
  const [hoTen, setHoTen] = useState('');
  const [email, setEmail] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');
  const [vaiTro, setVaiTro] = useState<VaiTro>('KE_TOAN');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const payload: CreateAccountRequest = {
      tenDangNhap: tenDangNhap.trim(),
      hoTen: hoTen.trim(),
      vaiTro,
      ...(email.trim() ? { email: email.trim() } : {}),
      ...(soDienThoai.trim() ? { soDienThoai: soDienThoai.trim() } : {}),
    };

    setSubmitting(true);
    try {
      const res = await adminAccountService.create(payload);
      onCreated(res);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl border border-slate-200 overflow-hidden">
        <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
          <h3 className="text-base font-bold text-slate-900">Tạo tài khoản BQT mới</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 text-lg leading-none cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 px-3.5 py-2.5 text-sm text-red-700">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Tên đăng nhập *
              </label>
              <input
                type="text"
                required
                value={tenDangNhap}
                onChange={(e) => setTenDangNhap(e.target.value)}
                placeholder="ketoan01"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Vai trò *</label>
              <select
                value={vaiTro}
                onChange={(e) => setVaiTro(e.target.value as VaiTro)}
                className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              >
                {ALL_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {VAI_TRO_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Họ và tên *</label>
            <input
              type="text"
              required
              value={hoTen}
              onChange={(e) => setHoTen(e.target.value)}
              placeholder="Nguyễn Văn B"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="email@bluemoon.vn"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Số điện thoại
              </label>
              <input
                type="text"
                value={soDienThoai}
                onChange={(e) => setSoDienThoai(e.target.value)}
                placeholder="0912345678"
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Đang tạo...' : 'Tạo tài khoản'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function TempPasswordModal({
  title,
  username,
  password,
  onClose,
}: {
  title: string;
  username?: string;
  password: string;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl bg-white shadow-xl border border-slate-200 p-6 space-y-4">
        <h3 className="text-base font-bold text-slate-900">{title}</h3>
        <p className="text-sm text-slate-600">
          Hãy gửi mật khẩu tạm thời này cho người dùng. Họ sẽ được yêu cầu đổi mật khẩu ngay sau khi
          đăng nhập.
        </p>

        {username && (
          <div className="text-sm text-slate-700">
            Tên đăng nhập: <span className="font-semibold">{username}</span>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-100 border border-slate-200 px-4 py-3">
          <code className="font-mono text-base font-bold text-slate-900 select-all">
            {password}
          </code>
          <button
            type="button"
            onClick={() => void handleCopy()}
            className="rounded-md bg-white border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            {copied ? 'Đã sao chép' : 'Sao chép'}
          </button>
        </div>

        <div className="flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-800 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}
