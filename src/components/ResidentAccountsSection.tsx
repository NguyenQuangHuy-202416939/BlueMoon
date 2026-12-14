import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { residentAccountService } from '../services';
import type { ResidentAccountResponse } from '../types/account';
import type { HoDangOOption } from '../types/vehicle';
import {
  TRANG_THAI_BADGES,
  TRANG_THAI_HO_LABELS,
  TRANG_THAI_LABELS,
} from '../constants/labels';
import { getErrorMessage } from '../utils/error';
import { formatDate, formatVnd } from '../utils/format';
import { TempPasswordModal } from './modals/AccountModals';
import { ConfirmModal } from './ui/ConfirmModal';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface ResidentAccountsSectionProps {
  canEdit: boolean;
}

type StatusFilter = 'ALL' | 'HOAT_DONG' | 'BI_KHOA' | 'DA_CHUYEN_DI';

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function ResidentAccountsSection({ canEdit }: ResidentAccountsSectionProps) {
  const toast = useToast();
  const [accounts, setAccounts] = useState<ResidentAccountResponse[]>([]);
  const [availableHouseholds, setAvailableHouseholds] = useState<HoDangOOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [selectedMaHGD, setSelectedMaHGD] = useState('');
  const [customUsername, setCustomUsername] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [confirmAction, setConfirmAction] = useState<{
    type: 'lock' | 'reset';
    account: ResidentAccountResponse;
  } | null>(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const [tempPasswordInfo, setTempPasswordInfo] = useState<{
    title: string;
    username: string;
    password: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [accList, hhList] = await Promise.all([
        residentAccountService.list(),
        residentAccountService.listHouseholdsWithoutAccount(),
      ]);
      setAccounts(accList);
      setAvailableHouseholds(hhList);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const totalCount = accounts.length;
  const activeCount = accounts.filter((a) => a.trangThai === 'HOAT_DONG').length;
  const lockedCount = accounts.filter((a) => a.trangThai === 'BI_KHOA').length;
  const movedOutCount = accounts.filter((a) => a.trangThaiHo === 'DA_CHUYEN_DI').length;

  const filteredAccounts = useMemo(() => {
    const q = normalizeText(search);
    return accounts.filter((acc) => {
      const matchesSearch =
        !q ||
        normalizeText(
          `${acc.maTKCuDan} ${acc.tenDangNhap} ${acc.maHGD} ${acc.tenHo} ${acc.soCanHo ?? ''} ${acc.maCanHo ?? ''} ${acc.tenChuHo ?? ''} ${acc.soDienThoaiChuHo ?? ''} ${acc.emailChuHo ?? ''}`,
        ).includes(q);

      const matchesStatus =
        statusFilter === 'ALL'
          ? true
          : statusFilter === 'DA_CHUYEN_DI'
            ? acc.trangThaiHo === 'DA_CHUYEN_DI'
            : acc.trangThai === statusFilter;

      return matchesSearch && matchesStatus;
    });
  }, [accounts, search, statusFilter]);

  function openCreateModal() {
    setCreateError(null);
    setCustomUsername('');
    setSelectedMaHGD(availableHouseholds[0]?.maHGD ?? '');
    setCreateOpen(true);
  }

  async function handleCreateSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!selectedMaHGD) {
      setCreateError('Vui lòng chọn hộ gia đình cần cấp tài khoản');
      return;
    }
    setCreating(true);
    setCreateError(null);
    try {
      const res = await residentAccountService.create({
        maHGD: selectedMaHGD,
        tenDangNhap: customUsername.trim() || undefined,
      });
      setCreateOpen(false);
      setTempPasswordInfo({
        title: `Đã cấp tài khoản Cổng Cư dân cho Phòng ${res.account.soCanHo ?? res.account.maHGD}`,
        username: res.account.tenDangNhap,
        password: res.matKhauTamThoi,
      });
      toast.success(`Đã cấp tài khoản @${res.account.tenDangNhap}`);
      await loadData();
    } catch (err) {
      const msg = getErrorMessage(err);
      setCreateError(msg);
      toast.error(msg);
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirmExecute() {
    if (!confirmAction) return;
    const { type, account } = confirmAction;
    setConfirmLoading(true);
    try {
      if (type === 'lock') {
        const willLock = account.trangThai === 'HOAT_DONG';
        const updated = await residentAccountService.setLocked(account.maTKCuDan, {
          khoa: willLock,
        });
        setAccounts((prev) =>
          prev.map((item) => (item.maTKCuDan === account.maTKCuDan ? updated : item)),
        );
        toast.success(
          willLock
            ? `Đã khóa tài khoản cư dân @${account.tenDangNhap}`
            : `Đã mở khóa tài khoản cư dân @${account.tenDangNhap}`,
        );
      } else {
        const res = await residentAccountService.resetPassword(account.maTKCuDan);
        setTempPasswordInfo({
          title: `Đã đặt lại mật khẩu cho Phòng ${account.soCanHo ?? account.maHGD}`,
          username: account.tenDangNhap,
          password: res.matKhauTamThoi,
        });
        toast.success(`Đã cấp mật khẩu tạm thời mới cho @${account.tenDangNhap}`);
        await loadData();
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirmLoading(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <header className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] border-l-4 border-l-[#092E2F] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-[#092E2F] text-[#F4DDA9] flex items-center justify-center shrink-0">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#092E2F]">
              Tài khoản Cổng Cư dân (theo Hộ gia đình)
            </h2>
            <p className="text-xs text-[#57534E]">
              Mỗi hộ gia đình được cấp 1 tài khoản đại diện để tra cứu thành viên, phương tiện, hóa
              đơn phí và phiếu thu PDF
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadData()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#44403C] disabled:opacity-60 cursor-pointer transition-colors"
          >
            Làm mới
          </button>
          {canEdit && (
            <button
              type="button"
              disabled={availableHouseholds.length === 0}
              title={
                availableHouseholds.length === 0
                  ? 'Tất cả các hộ đang ở đều đã được cấp tài khoản cư dân'
                  : 'Cấp tài khoản Cổng Cư dân cho hộ đang ở'
              }
              onClick={openCreateModal}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-4 py-2 text-xs sm:text-sm font-semibold text-white disabled:opacity-50 cursor-pointer transition-colors"
            >
              <span>+ Cấp tài khoản hộ</span>
              {availableHouseholds.length > 0 && (
                <span className="rounded-full bg-[#C9A25B] px-1.5 py-0.2 text-[10px] font-bold text-[#092E2F]">
                  {availableHouseholds.length}
                </span>
              )}
            </button>
          )}
        </div>
      </header>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#C8DAD4] bg-[#EDF2F0] p-4">
          <div className="text-xs font-semibold text-[#57534E]">Tổng tài khoản cư dân</div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-12" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold text-[#092E2F]">{totalCount}</div>
          )}
        </div>
        <div className="rounded-2xl border border-[#B3DEC9] bg-[#E6F4EE] p-4">
          <div className="text-xs font-semibold text-[#57534E]">Đang hoạt động</div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-12" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold text-[#0B5A48]">{activeCount}</div>
          )}
        </div>
        <div className="rounded-2xl border border-[#F1C4CC] bg-[#FBECEF] p-4">
          <div className="text-xs font-semibold text-[#57534E]">Đang bị khóa</div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-12" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold text-[#BE314F]">{lockedCount}</div>
          )}
        </div>
        <div className="rounded-2xl border border-[#F2D69E] bg-[#FDF4E3] p-4">
          <div className="text-xs font-semibold text-[#57534E]">Hộ đang ở chưa có TK</div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-12" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold text-[#8F6820]">
              {availableHouseholds.length}
            </div>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FBECEF] border border-[#F1C4CC] px-5 py-3.5 text-sm font-medium text-[#BE314F]"
        >
          {error}
        </div>
      )}

      {/* Table */}
      <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
        <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Tìm số phòng, tên hộ, chủ hộ, SĐT hoặc @username..."
            className="w-full sm:w-80 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
          />

          <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1">
            {(
              [
                { id: 'ALL', label: 'Tất cả', count: totalCount },
                { id: 'HOAT_DONG', label: 'Hoạt động', count: activeCount },
                { id: 'BI_KHOA', label: 'Bị khóa', count: lockedCount },
                { id: 'DA_CHUYEN_DI', label: 'Hộ đã chuyển đi', count: movedOutCount },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs cursor-pointer transition-colors ${
                  statusFilter === pill.id
                    ? 'bg-[#0B3B3C] text-white font-semibold'
                    : 'text-[#44403C] hover:text-[#092E2F] font-medium'
                }`}
              >
                <span>{pill.label}</span>
                <span className="font-mono text-[11px] opacity-85">{pill.count}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full divide-y divide-[#E2DACB] text-sm">
            <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
              <tr>
                <th className="px-4 py-3.5">Căn hộ &amp; Hộ gia đình</th>
                <th className="px-3 py-3.5">Chủ hộ đại diện</th>
                <th className="px-3 py-3.5">Tài khoản</th>
                <th className="px-3 py-3.5 text-right">Công nợ hiện tại</th>
                <th className="px-3 py-3.5">Trạng thái</th>
                <th className="px-3 py-3.5 hidden lg:table-cell">Ngày cấp</th>
                {canEdit && <th className="px-4 py-3.5 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {loading ? (
                <TableSkeletonRows rows={5} cols={canEdit ? 7 : 6} />
              ) : filteredAccounts.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 7 : 6} className="px-6 py-8">
                    <EmptyState
                      title="Chưa có tài khoản cư dân phù hợp"
                      description="Cấp tài khoản cho hộ gia đình đang ở để cư dân có thể đăng nhập Cổng Cư dân."
                    />
                  </td>
                </tr>
              ) : (
                filteredAccounts.map((acc) => {
                  const isLocked = acc.trangThai === 'BI_KHOA';
                  const movedOut = acc.trangThaiHo === 'DA_CHUYEN_DI';
                  return (
                    <tr
                      key={acc.maTKCuDan}
                      className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="font-semibold text-[#092E2F]">
                            {acc.soCanHo ? `Phòng ${acc.soCanHo}` : acc.maHGD}
                          </span>
                          {movedOut && (
                            <span className="inline-flex rounded-full border border-[#F1C4CC] bg-[#FBECEF] px-2 py-0.5 text-[10px] font-semibold text-[#BE314F]">
                              {TRANG_THAI_HO_LABELS.DA_CHUYEN_DI}
                            </span>
                          )}
                        </div>
                        <div className="text-xs text-[#44403C]">{acc.tenHo}</div>
                        <div className="font-mono text-[11px] text-[#78716C]">
                          {acc.maHGD}
                          {acc.tang != null ? ` · Tầng ${acc.tang}` : ''}
                        </div>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="font-medium text-[#1C1917]">{acc.tenChuHo || '—'}</div>
                        <div className="font-mono text-xs text-[#78716C]">
                          {acc.soDienThoaiChuHo || '—'}
                        </div>
                        {acc.emailChuHo && (
                          <div className="text-[11px] text-[#57534E] truncate max-w-[190px]">
                            {acc.emailChuHo}
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs font-bold text-[#092E2F]">
                          @{acc.tenDangNhap}
                        </div>
                        <div className="font-mono text-[11px] text-[#78716C]">{acc.maTKCuDan}</div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs whitespace-nowrap">
                        {acc.tongNo > 0 ? (
                          <span className="font-bold text-[#BE314F]">{formatVnd(acc.tongNo)}</span>
                        ) : (
                          <span className="font-medium text-[#0B5A48]">Không nợ</span>
                        )}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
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
                      <td className="px-3 py-3.5 font-mono text-xs text-[#57534E] whitespace-nowrap hidden lg:table-cell">
                        {formatDate(acc.ngayTao)}
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'lock', account: acc })}
                              className={`rounded-lg border px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors ${
                                isLocked
                                  ? 'border-[#B3DEC9] bg-[#E6F4EE] text-[#0B5A48] hover:bg-[#0B5A48] hover:text-white'
                                  : 'border-[#F1C4CC] bg-[#FBECEF] text-[#BE314F] hover:bg-[#BE314F] hover:text-white'
                              }`}
                            >
                              {isLocked ? 'Mở khóa' : 'Khóa'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmAction({ type: 'reset', account: acc })}
                              className="rounded-lg border border-[#F2D69E] bg-[#FDF4E3] text-[#8F6820] hover:bg-[#C9A25B] hover:text-[#092E2F] px-2.5 py-1 text-xs font-medium cursor-pointer transition-colors"
                            >
                              Đặt lại MK
                            </button>
                          </div>
                        </td>
                      )}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Modal: Cấp tài khoản cư dân mới */}
      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => !creating && setCreateOpen(false)}
        >
          <div
            className="animate-modal-in w-full max-w-md rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#092E2F] px-5 py-4 flex items-center justify-between text-white">
              <div>
                <h3 className="text-base font-bold">Cấp tài khoản Cổng Cư dân</h3>
                <p className="text-xs text-[#F3EFE6]/75 mt-0.5">
                  Tài khoản gắn trực tiếp theo Hộ gia đình (1 hộ = 1 tài khoản)
                </p>
              </div>
              <button
                type="button"
                onClick={() => !creating && setCreateOpen(false)}
                className="text-white/75 hover:text-white text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <form onSubmit={(e) => void handleCreateSubmit(e)} className="p-5 space-y-4">
              {createError && (
                <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-3.5 py-2.5 text-xs font-medium text-[#BE314F]">
                  {createError}
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  Chọn hộ gia đình đang ở <span className="text-[#BE314F]">*</span>
                </label>
                <select
                  required
                  value={selectedMaHGD}
                  onChange={(e) => setSelectedMaHGD(e.target.value)}
                  className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2.5 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                >
                  {availableHouseholds.map((h) => (
                    <option key={h.maHGD} value={h.maHGD}>
                      Phòng {h.soCanHo} — {h.tenHo} ({h.maHGD})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  Tên đăng nhập (không bắt buộc)
                </label>
                <input
                  type="text"
                  value={customUsername}
                  onChange={(e) => setCustomUsername(e.target.value)}
                  placeholder="Để trống sẽ tự sinh theo số phòng (VD: cudan_501)"
                  className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none"
                />
                <p className="text-[11px] text-[#78716C] mt-1">
                  Hệ thống tự sinh mật khẩu tạm thời 12 ký tự và yêu cầu cư dân đổi mật khẩu ở lần
                  đăng nhập đầu tiên.
                </p>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  disabled={creating}
                  onClick={() => setCreateOpen(false)}
                  className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-xs font-semibold text-[#44403C] hover:bg-[#F2EDE4] cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={creating || !selectedMaHGD}
                  className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                >
                  {creating ? 'Đang cấp...' : 'Cấp tài khoản'}
                </button>
              </div>
            </form>
          </div>
        </div>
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
              ? `Khóa tài khoản Phòng ${confirmAction.account.soCanHo ?? confirmAction.account.maHGD}?`
              : `Mở khóa tài khoản Phòng ${confirmAction.account.soCanHo ?? confirmAction.account.maHGD}?`
            : `Đặt lại mật khẩu cho @${confirmAction?.account.tenDangNhap ?? ''}?`
        }
        description={
          confirmAction?.type === 'lock'
            ? confirmAction.account.trangThai === 'HOAT_DONG'
              ? `Tài khoản @${confirmAction.account.tenDangNhap} sẽ không thể đăng nhập Cổng Cư dân nữa.`
              : `Khôi phục quyền đăng nhập Cổng Cư dân cho tài khoản @${confirmAction.account.tenDangNhap}.`
            : `Hệ thống sẽ sinh mật khẩu tạm thời mới 12 ký tự cho @${confirmAction?.account.tenDangNhap ?? ''} và yêu cầu đổi mật khẩu sau khi đăng nhập.`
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
