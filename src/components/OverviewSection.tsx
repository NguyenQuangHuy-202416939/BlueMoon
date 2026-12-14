import { useCallback, useEffect, useRef, useState } from 'react';
import {
  adminAccountService,
  apartmentService,
  feeService,
  paymentService,
  residentService,
  statisticsService,
  temporaryResidenceService,
  vehicleService,
} from '../services';
import type { AccountResponse, MeResponse, VaiTro } from '../types/account';
import type {
  CanHoResponse,
  NhanKhauResponse,
  TamTruTamVangResponse,
} from '../types/resident';
import type { PhuongTienResponse } from '../types/vehicle';
import type {
  DotThuResponse,
  HouseholdDebtSummary,
  LoaiKhoanThuResponse,
} from '../types/fee';
import type { StatisticsDashboardResponse } from '../types/statistics';
import { formatVnd } from '../utils/format';
import {
  TRANG_THAI_BADGES,
  TRANG_THAI_LABELS,
  VAI_TRO_BADGES,
  VAI_TRO_CHART_COLORS,
  VAI_TRO_LABELS,
  getAvatarToneClass,
} from '../constants/labels';
import { getErrorMessage } from '../utils/error';
import type { NavSection } from './DashboardLayout';
import { AccountDetailModal, TempPasswordModal } from './modals/AccountModals';
import { ConfirmModal } from './ui/ConfirmModal';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface OverviewSectionProps {
  user: MeResponse;
  onNavigate: (section: NavSection) => void;
  refreshKey?: number;
  onAccountMutated?: () => void;
}

type StatusFilter = 'ALL' | 'HOAT_DONG' | 'BI_KHOA';

const ROLE_ORDER: VaiTro[] = ['ADMIN', 'TRUONG_BQT', 'KE_TOAN', 'QUAN_LY_DAN_CU'];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'BM';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function OverviewSection({
  user,
  onNavigate,
  refreshKey = 0,
  onAccountMutated,
}: OverviewSectionProps) {
  const toast = useToast();
  const [accounts, setAccounts] = useState<AccountResponse[]>([]);
  const [loadingStats, setLoadingStats] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [openMenuId, setOpenMenuId] = useState<string | null>(null);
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

  const tableAreaRef = useRef<HTMLDivElement>(null);
  const isAdmin = user.vaiTro === 'ADMIN';
  const canViewResidentModules =
    user.vaiTro === 'QUAN_LY_DAN_CU' || user.vaiTro === 'TRUONG_BQT';
  const canViewFeeModules = user.vaiTro === 'KE_TOAN' || user.vaiTro === 'TRUONG_BQT';

  const [residentStats, setResidentStats] = useState<{
    apartments: CanHoResponse[];
    residents: NhanKhauResponse[];
    tempResidences: TamTruTamVangResponse[];
    vehicles: PhuongTienResponse[];
  } | null>(null);
  const [loadingResidentStats, setLoadingResidentStats] = useState(false);

  const loadResidentStats = useCallback(async () => {
    if (!canViewResidentModules) return;
    setLoadingResidentStats(true);
    try {
      const [apartments, residents, tempResidences, vehicles] = await Promise.all([
        apartmentService.search(),
        residentService.search(),
        temporaryResidenceService.search(),
        vehicleService.search().catch(() => [] as PhuongTienResponse[]),
      ]);
      setResidentStats({ apartments, residents, tempResidences, vehicles });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingResidentStats(false);
    }
  }, [canViewResidentModules, toast]);

  useEffect(() => {
    if (!canViewResidentModules) return;
    void loadResidentStats();
  }, [canViewResidentModules, loadResidentStats]);

  const [feeStats, setFeeStats] = useState<{
    feeTypes: LoaiKhoanThuResponse[];
    campaigns: DotThuResponse[];
    households: HouseholdDebtSummary[];
    totalNotices: number;
    dashboard: StatisticsDashboardResponse | null;
  } | null>(null);
  const [loadingFeeStats, setLoadingFeeStats] = useState(false);

  const loadFeeStats = useCallback(async () => {
    if (!canViewFeeModules) return;
    setLoadingFeeStats(true);
    try {
      const [feeTypes, campaigns, households, noticePage, dashboard] = await Promise.all([
        feeService.listTypes(),
        feeService.listCampaigns(),
        paymentService.searchHouseholds(),
        feeService.searchNotices({ page: 0, size: 1 }),
        statisticsService.getDashboard().catch(() => null),
      ]);
      setFeeStats({
        feeTypes,
        campaigns,
        households,
        totalNotices: noticePage.totalElements,
        dashboard,
      });
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingFeeStats(false);
    }
  }, [canViewFeeModules, toast]);

  useEffect(() => {
    if (!canViewFeeModules) return;
    void loadFeeStats();
  }, [canViewFeeModules, loadFeeStats]);

  const loadStats = useCallback(async () => {
    if (!isAdmin) return;
    setLoadingStats(true);
    setStatsError(null);
    try {
      const data = await adminAccountService.list();
      setAccounts(data);
    } catch (err) {
      const msg = getErrorMessage(err);
      setStatsError(msg);
      toast.error(msg);
    } finally {
      setLoadingStats(false);
    }
  }, [isAdmin, toast]);

  useEffect(() => {
    if (!isAdmin) return;
    void loadStats();
  }, [isAdmin, loadStats, refreshKey]);

  useEffect(() => {
    if (!openMenuId) return;

    function handleClickOutside(e: MouseEvent) {
      if (tableAreaRef.current && !tableAreaRef.current.contains(e.target as Node)) {
        setOpenMenuId(null);
      }
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpenMenuId(null);
      }
    }

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenuId]);

  async function handleConfirmExecute() {
    if (!confirmAction) return;
    const { type, account } = confirmAction;
    setConfirmLoading(true);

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
        await loadStats();
        onAccountMutated?.();
      }
      setConfirmAction(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setConfirmLoading(false);
    }
  }

  const totalCount = accounts.length;
  const activeCount = accounts.filter((a) => a.trangThai === 'HOAT_DONG').length;
  const lockedCount = accounts.filter((a) => a.trangThai === 'BI_KHOA').length;
  const mustChangePwdCount = accounts.filter((a) => a.batBuocDoiMatKhau).length;

  const sortedRecentAccounts = [...accounts]
    .sort((a, b) => new Date(b.ngayTao).getTime() - new Date(a.ngayTao).getTime())
    .filter((acc) => statusFilter === 'ALL' || acc.trangThai === statusFilter)
    .slice(0, 8);

  if (!isAdmin) {
    const apartments = residentStats?.apartments ?? [];
    const residents = residentStats?.residents ?? [];
    const tempResidences = residentStats?.tempResidences ?? [];
    const vehicles = residentStats?.vehicles ?? [];
    const totalApartments = apartments.length;
    const occupiedApartments = apartments.filter((a) => a.trangThai === 'DANG_O').length;
    const activeResidents = residents.filter((r) => Boolean(r.maCanHo)).length;
    const activeTemp = tempResidences.filter((t) => t.trangThai === 'HIEU_LUC').length;
    const activeVehicles = vehicles.filter((v) => v.trangThai === 'DANG_GUI').length;
    const activeFeeTypes = (feeStats?.feeTypes ?? []).filter((f) => f.trangThai === 'HOAT_DONG').length;
    const openCampaigns = (feeStats?.campaigns ?? []).filter((c) => c.trangThai !== 'DA_KHOA').length;
    const debtorHouseholds =
      feeStats?.dashboard?.soHoConNo ??
      (feeStats?.households ?? []).filter((h) => h.tongNo > 0).length;
    const totalOutstandingDebt =
      feeStats?.dashboard?.tongNo ??
      (feeStats?.households ?? []).reduce((sum, h) => sum + (h.tongNo ?? 0), 0);
    const totalCollected = feeStats?.dashboard?.tongThu ?? 0;
    const totalReceipts = feeStats?.dashboard?.soPhieuThu ?? 0;

    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <HeroCard
            user={user}
            isAdmin={false}
            totalCount={0}
            activeCount={0}
            loading={false}
            onNavigate={onNavigate}
          />

          <div className="xl:col-span-7 rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] overflow-hidden flex flex-col justify-between">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-6 py-4">
              <h3 className="text-base font-bold text-[#092E2F]">Thông tin phiên làm việc</h3>
              <p className="text-xs text-[#57534E] mt-0.5">
                Dữ liệu tài khoản Ban Quản trị đang đăng nhập
              </p>
            </div>

            <div className="p-6 space-y-5 flex-1 flex flex-col justify-between">
              <dl className="divide-y divide-[#E5E0D8] text-sm">
                <SessionRow label="Mã thành viên" value={user.maTV} mono />
                <SessionRow label="Tên đăng nhập" value={`@${user.tenDangNhap}`} mono />
                <SessionRow label="Email" value={user.email || 'Chưa cập nhật'} />
                <SessionRow
                  label="Số điện thoại"
                  value={user.soDienThoai || 'Chưa cập nhật'}
                  mono={Boolean(user.soDienThoai)}
                />
              </dl>

              <div
                className={`rounded-xl border-l-4 px-4 py-3.5 text-sm ${
                  user.batBuocDoiMatKhau
                    ? 'border-l-[#C9A25B] bg-[#FDF4E3] text-[#8F6820]'
                    : 'border-l-[#0B5A48] bg-[#E6F4EE] text-[#0B5A48]'
                }`}
              >
                <div className="font-semibold">
                  {user.batBuocDoiMatKhau
                    ? 'Tài khoản đang sử dụng mật khẩu tạm thời'
                    : 'Trạng thái bảo mật ổn định'}
                </div>
                <p className="text-xs mt-1 opacity-90">
                  {user.batBuocDoiMatKhau
                    ? 'Vui lòng chuyển tới Hồ sơ & Bảo mật để đổi mật khẩu mới (8–72 ký tự).'
                    : 'Phiên đăng nhập được xác thực qua JWT token an toàn.'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {canViewFeeModules && (
          <section className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] overflow-hidden">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#092E2F]">
                  Tổng quan Khoản thu &amp; Công nợ
                </h3>
                <p className="text-xs text-[#57534E] mt-0.5">
                  {user.vaiTro === 'KE_TOAN'
                    ? 'Toàn quyền cấu hình đơn giá, lập kỳ thu, phát hành thông báo và thu tiền hộ gia đình'
                    : 'Chế độ giám sát (chỉ xem) toàn bộ khoản thu, thông báo phí và công nợ'}
                </p>
              </div>
              <button
                type="button"
                disabled={loadingFeeStats}
                onClick={() => void loadFeeStats()}
                className="rounded-full border border-[#D8CFC0] bg-[#FCFBF8] hover:bg-white px-3.5 py-1.5 text-xs font-medium text-[#44403C] cursor-pointer"
              >
                Làm mới
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('payments')}
                  className="text-left rounded-xl border border-l-4 border-[#F1C4CC] border-l-[#BE314F] bg-[#FBECEF] px-4 py-3.5 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                >
                  <div className="text-xs font-semibold text-[#57534E]">Tổng dư nợ hiện tại</div>
                  {loadingFeeStats ? (
                    <Skeleton className="mt-2 h-7 w-24" />
                  ) : (
                    <div className="mt-1 font-mono text-lg sm:text-xl font-bold text-[#BE314F] truncate">
                      {formatVnd(totalOutstandingDebt)}
                    </div>
                  )}
                  <div className="mt-1 text-[11px] font-medium text-[#BE314F]">
                    {debtorHouseholds} hộ đang còn nợ →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('fees')}
                  className="text-left rounded-xl border border-l-4 border-[#C8DAD4] border-l-[#0B3B3C] bg-[#EDF2F0] px-4 py-3.5 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                >
                  <div className="text-xs font-semibold text-[#57534E]">Thông báo thu</div>
                  {loadingFeeStats ? (
                    <Skeleton className="mt-2 h-7 w-12" />
                  ) : (
                    <div className="mt-1 font-mono text-2xl font-bold text-[#092E2F]">
                      {feeStats?.totalNotices ?? 0}
                    </div>
                  )}
                  <div className="mt-1 text-[11px] font-medium text-[#0B3B3C]">
                    Xem danh sách thông báo →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('statistics')}
                  className="text-left rounded-xl border border-l-4 border-[#B3DEC9] border-l-[#0B5A48] bg-[#E6F4EE] px-4 py-3.5 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                >
                  <div className="text-xs font-semibold text-[#57534E]">Tổng thực thu lũy kế</div>
                  {loadingFeeStats ? (
                    <Skeleton className="mt-2 h-7 w-24" />
                  ) : (
                    <div className="mt-1 font-mono text-lg sm:text-xl font-bold text-[#0B5A48] truncate">
                      {formatVnd(totalCollected)}
                    </div>
                  )}
                  <div className="mt-1 text-[11px] font-medium text-[#0B5A48]">
                    {totalReceipts} phiếu thu · {activeFeeTypes} khoản đang dùng →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('fees')}
                  className="text-left rounded-xl border border-l-4 border-[#F2D69E] border-l-[#C9A25B] bg-[#FDF4E3] px-4 py-3.5 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                >
                  <div className="text-xs font-semibold text-[#57534E]">Đợt quỹ đang mở</div>
                  {loadingFeeStats ? (
                    <Skeleton className="mt-2 h-7 w-12" />
                  ) : (
                    <div className="mt-1 font-mono text-2xl font-bold text-[#8F6820]">
                      {openCampaigns}
                    </div>
                  )}
                  <div className="mt-1 text-[11px] font-medium text-[#8F6820]">
                    Xem đợt đóng góp →
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('statistics')}
                  className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-4 py-2 text-xs sm:text-sm font-semibold text-white cursor-pointer transition-colors"
                >
                  Mở Thống kê &amp; Xuất báo cáo →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('payments')}
                  className="rounded-xl border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-4 py-2 text-xs sm:text-sm font-semibold text-[#092E2F] cursor-pointer transition-colors"
                >
                  Mở Thu tiền &amp; Công nợ →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('fees')}
                  className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-4 py-2 text-xs sm:text-sm font-semibold text-[#092E2F] cursor-pointer transition-colors"
                >
                  Mở Khoản thu &amp; Thông báo →
                </button>
              </div>
            </div>
          </section>
        )}

        {canViewResidentModules && (
          <section className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] overflow-hidden">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-6 py-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#092E2F]">
                  Tổng quan Căn hộ &amp; Dân cư
                </h3>
                <p className="text-xs text-[#57534E] mt-0.5">
                  {user.vaiTro === 'QUAN_LY_DAN_CU'
                    ? 'Toàn quyền cập nhật căn hộ, nhân khẩu, biến động, tạm trú/tạm vắng và phương tiện gửi xe'
                    : 'Chế độ giám sát (chỉ xem) toàn bộ dữ liệu căn hộ, cư dân và phương tiện'}
                </p>
              </div>
              <button
                type="button"
                disabled={loadingResidentStats}
                onClick={() => void loadResidentStats()}
                className="rounded-full border border-[#D8CFC0] bg-[#FCFBF8] hover:bg-white px-3.5 py-1.5 text-xs font-medium text-[#44403C] cursor-pointer"
              >
                Làm mới
              </button>
            </div>

            <div className="p-6 space-y-5">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('apartments')}
                  className="text-left rounded-xl border border-l-4 border-[#C8DAD4] border-l-[#0B3B3C] bg-[#EDF2F0] px-4 py-3.5 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                >
                  <div className="text-xs font-semibold text-[#57534E]">Tổng căn hộ</div>
                  {loadingResidentStats ? (
                    <Skeleton className="mt-2 h-7 w-12" />
                  ) : (
                    <div className="mt-1 font-mono text-2xl font-bold text-[#092E2F]">
                      {totalApartments}
                    </div>
                  )}
                  <div className="mt-1 text-[11px] font-medium text-[#0B3B3C]">
                    Nhấn để mở danh sách →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('apartments')}
                  className="text-left rounded-xl border border-l-4 border-[#B3DEC9] border-l-[#0B5A48] bg-[#E6F4EE] px-4 py-3.5 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                >
                  <div className="text-xs font-semibold text-[#57534E]">Căn hộ đang ở</div>
                  {loadingResidentStats ? (
                    <Skeleton className="mt-2 h-7 w-12" />
                  ) : (
                    <div className="mt-1 font-mono text-2xl font-bold text-[#0B5A48]">
                      {occupiedApartments}
                    </div>
                  )}
                  <div className="mt-1 text-[11px] font-medium text-[#0B5A48]">
                    Xem chi tiết căn hộ →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('residents')}
                  className="text-left rounded-xl border border-l-4 border-[#F2D69E] border-l-[#C9A25B] bg-[#FDF4E3] px-4 py-3.5 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                >
                  <div className="text-xs font-semibold text-[#57534E]">Nhân khẩu đang cư trú</div>
                  {loadingResidentStats ? (
                    <Skeleton className="mt-2 h-7 w-12" />
                  ) : (
                    <div className="mt-1 font-mono text-2xl font-bold text-[#8F6820]">
                      {activeResidents}
                    </div>
                  )}
                  <div className="mt-1 text-[11px] font-medium text-[#8F6820]">
                    Xem danh sách cư dân →
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => onNavigate('temporary-residences')}
                  className="text-left rounded-xl border border-l-4 border-[#C5D3EB] border-l-[#1E3A6D] bg-[#EBF0F8] px-4 py-3.5 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]"
                >
                  <div className="text-xs font-semibold text-[#57534E]">Tạm trú / vắng hiệu lực</div>
                  {loadingResidentStats ? (
                    <Skeleton className="mt-2 h-7 w-12" />
                  ) : (
                    <div className="mt-1 font-mono text-2xl font-bold text-[#1E3A6D]">
                      {activeTemp}
                    </div>
                  )}
                  <div className="mt-1 text-[11px] font-medium text-[#1E3A6D]">
                    Xem phiếu khai báo →
                  </div>
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onNavigate('apartments')}
                  className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-4 py-2 text-xs sm:text-sm font-semibold text-white cursor-pointer transition-colors"
                >
                  Mở Quản lý Căn hộ →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('residents')}
                  className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-4 py-2 text-xs sm:text-sm font-semibold text-[#092E2F] cursor-pointer transition-colors"
                >
                  Mở Cư dân &amp; Biến động →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('temporary-residences')}
                  className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-4 py-2 text-xs sm:text-sm font-semibold text-[#092E2F] cursor-pointer transition-colors"
                >
                  Mở Tạm trú / Tạm vắng →
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('vehicles')}
                  className="rounded-xl border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-4 py-2 text-xs sm:text-sm font-semibold text-[#092E2F] cursor-pointer transition-colors"
                >
                  Mở Phương tiện ({activeVehicles} đang gửi) →
                </button>
              </div>
            </div>
          </section>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {statsError && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FBECEF] border border-[#F1C4CC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm font-medium text-[#BE314F]">{statsError}</p>
          <button
            type="button"
            onClick={() => void loadStats()}
            className="rounded-full bg-[#BE314F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A32641] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Tier 1: Bento Grid (Hero Card Left + Role/Status Card Right) */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        <HeroCard
          user={user}
          isAdmin
          totalCount={totalCount}
          activeCount={activeCount}
          loading={loadingStats}
          onNavigate={onNavigate}
        />

        {/* Right Card: Role Donut + 3 Status Cards */}
        <div className="xl:col-span-7 rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] overflow-hidden flex flex-col">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-6 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-[#092E2F]">Phân bố vai trò &amp; Trạng thái</h3>
              <p className="text-xs text-[#57534E] mt-0.5">
                Cơ cấu nhân sự Ban Quản trị &amp; tình trạng tài khoản hiện hành
              </p>
            </div>
            <button
              type="button"
              disabled={loadingStats}
              onClick={() => void loadStats()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D8CFC0] bg-[#FCFBF8] hover:bg-white px-3 py-1.5 text-xs font-medium text-[#44403C] disabled:opacity-60 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
            >
              <svg
                className={`h-3.5 w-3.5 text-[#57534E] transition-transform duration-500 ${
                  loadingStats ? 'animate-spin' : ''
                }`}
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
          </div>

          <div className="p-6 flex-1 flex items-center">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center w-full">
              {/* Donut Chart + Legend */}
              <div className="md:col-span-7">
                {loadingStats ? (
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <Skeleton className="h-40 w-40 rounded-full shrink-0" />
                    <div className="flex-1 w-full space-y-3">
                      {ROLE_ORDER.map((r) => (
                        <Skeleton key={r} className="h-4 w-full" />
                      ))}
                    </div>
                  </div>
                ) : totalCount === 0 ? (
                  <EmptyState
                    title="Chưa có dữ liệu vai trò"
                    description="Tạo tài khoản BQT mới để xem biểu đồ phân bố."
                  />
                ) : (
                  <div className="flex flex-col sm:flex-row items-center gap-5">
                    <RoleDonutChart accounts={accounts} totalCount={totalCount} />
                    <div className="flex-1 w-full space-y-2.5">
                      {ROLE_ORDER.map((role) => {
                        const count = accounts.filter((a) => a.vaiTro === role).length;
                        return (
                          <div key={role} className="flex items-center justify-between gap-3 text-sm">
                            <div className="flex items-center gap-2 min-w-0">
                              <span
                                className="h-2.5 w-2.5 rounded-full shrink-0"
                                style={{ backgroundColor: VAI_TRO_CHART_COLORS[role] }}
                              />
                              <span className="text-[#44403C] truncate text-xs sm:text-sm">
                                {VAI_TRO_LABELS[role]}
                              </span>
                            </div>
                            <span className="font-mono text-xs font-semibold text-[#092E2F] shrink-0">
                              {count}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>

              {/* 3 Vertical Pastel Status Cards */}
              <div className="md:col-span-5 space-y-3">
                <StatusCard
                  label="Đang hoạt động"
                  value={activeCount}
                  loading={loadingStats}
                  borderClass="border-l-[#0B5A48] bg-[#E6F4EE] border border-[#B3DEC9]"
                  valueClass="text-[#0B5A48]"
                />
                <StatusCard
                  label="Đang bị khóa"
                  value={lockedCount}
                  loading={loadingStats}
                  borderClass="border-l-[#BE314F] bg-[#FBECEF] border border-[#F1C4CC]"
                  valueClass="text-[#BE314F]"
                />
                <StatusCard
                  label="Chờ đổi mật khẩu"
                  value={mustChangePwdCount}
                  loading={loadingStats}
                  borderClass="border-l-[#C9A25B] bg-[#FDF4E3] border border-[#F2D69E]"
                  valueClass="text-[#8F6820]"
                />
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Tier 2: Full-width Recent Accounts Table */}
      <section
        ref={tableAreaRef}
        className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] overflow-visible"
      >
        <div className="bg-[#F2EDE4] rounded-t-2xl px-5 sm:px-6 py-4 border-b border-[#D8CFC0] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">Tài khoản tạo gần đây</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Hiển thị tối đa 8 thành viên mới nhất theo ngày khởi tạo
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {/* Quick Pill Filter */}
            <div className="inline-flex items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1">
              {(
                [
                  { id: 'ALL', label: `Tất cả (${totalCount})` },
                  { id: 'HOAT_DONG', label: `Hoạt động (${activeCount})` },
                  { id: 'BI_KHOA', label: `Bị khóa (${lockedCount})` },
                ] as const
              ).map((pill) => {
                const active = statusFilter === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setStatusFilter(pill.id)}
                    className={`rounded-full px-3 py-1 text-xs transition-all duration-200 ease-out active:scale-[0.97] cursor-pointer ${
                      active
                        ? 'bg-[#0B3B3C] text-white font-semibold shadow-sm'
                        : 'text-[#44403C] hover:text-[#092E2F] hover:bg-[#FCFBF8]/60 font-medium'
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="text-xs sm:text-sm font-semibold text-[#0B3B3C] hover:text-[#124E4F] transition-all duration-200 ease-out hover:-translate-y-0.5 cursor-pointer"
            >
              Xem tất cả →
            </button>
          </div>
        </div>

        <div className="overflow-x-auto rounded-b-2xl">
          <table className="w-full divide-y divide-[#E2DACB] text-sm">
            <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
              <tr>
                <th className="px-5 py-3.5">Thành viên</th>
                <th className="px-4 py-3.5">Mã BQT</th>
                <th className="px-4 py-3.5">Tài khoản</th>
                <th className="px-4 py-3.5">Vai trò</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                <th className="px-5 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {loadingStats ? (
                <TableSkeletonRows rows={5} cols={6} />
              ) : sortedRecentAccounts.length === 0 ? (
                <tr className="bg-[#FCFBF8]">
                  <td colSpan={6} className="px-6 py-6">
                    <EmptyState
                      title="Không có tài khoản nào phù hợp"
                      description={
                        statusFilter === 'ALL'
                          ? 'Chưa có tài khoản BQT nào trong hệ thống.'
                          : 'Không có tài khoản nào thuộc trạng thái đang chọn.'
                      }
                      action={
                        statusFilter !== 'ALL' ? (
                          <button
                            type="button"
                            onClick={() => setStatusFilter('ALL')}
                            className="rounded-full border border-[#D8CFC0] bg-white px-4 py-1.5 text-xs font-semibold text-[#0B3B3C] hover:bg-[#F2EDE4] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                          >
                            Hiển thị tất cả
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                sortedRecentAccounts.map((acc, idx) => {
                  const isSelf = acc.tenDangNhap === user.tenDangNhap;
                  const isLocked = acc.trangThai === 'BI_KHOA';
                  const isMenuOpen = openMenuId === acc.maTV;
                  const openUpwards =
                    sortedRecentAccounts.length > 2 && idx >= sortedRecentAccounts.length - 2;

                  return (
                    <tr
                      key={acc.maTV}
                      className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-3 min-w-[180px]">
                          <div
                            className={`h-9 w-9 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${getAvatarToneClass(
                              acc.maTV,
                            )}`}
                          >
                            {getInitials(acc.hoTen)}
                          </div>
                          <div className="min-w-0">
                            <div className="font-semibold text-[#1C1917] truncate flex items-center gap-1.5">
                              <span className="truncate">{acc.hoTen}</span>
                              {isSelf && (
                                <span className="rounded-full bg-[#0B3B3C]/10 border border-[#0B3B3C]/20 px-2 py-0.5 text-[10px] font-semibold text-[#0B3B3C] shrink-0">
                                  Bạn
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-[#78716C] truncate">
                              {acc.email || acc.soDienThoai || 'Chưa có liên hệ'}
                            </div>
                          </div>
                        </div>
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs font-semibold text-[#0B3B3C] whitespace-nowrap">
                        {acc.maTV}
                      </td>

                      <td className="px-4 py-3.5 font-mono text-xs text-[#44403C] whitespace-nowrap">
                        @{acc.tenDangNhap}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            VAI_TRO_BADGES[acc.vaiTro]
                          }`}
                        >
                          {VAI_TRO_LABELS[acc.vaiTro]}
                        </span>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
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

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center justify-end gap-1.5 relative">
                          {/* View Details Button */}
                          <button
                            type="button"
                            title="Xem chi tiết"
                            aria-label={`Xem chi tiết ${acc.hoTen}`}
                            onClick={() => {
                              setOpenMenuId(null);
                              setDetailAccount(acc);
                            }}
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

                          {/* More Actions (...) Dropdown */}
                          <button
                            type="button"
                            title="Thao tác khác"
                            aria-label={`Thao tác cho ${acc.hoTen}`}
                            aria-expanded={isMenuOpen}
                            onClick={() => setOpenMenuId(isMenuOpen ? null : acc.maTV)}
                            className="h-8 w-8 rounded-lg border border-[#D8CFC0] bg-white text-[#44403C] hover:bg-[#0B3B3C] hover:text-white hover:border-[#0B3B3C] inline-flex items-center justify-center cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                          >
                            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M6.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM12.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0zM18.75 12a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
                              />
                            </svg>
                          </button>

                          {isMenuOpen && (
                            <div
                              role="menu"
                              className={`animate-modal-in absolute right-0 w-48 rounded-xl bg-[#FCFBF8] border border-[#D8CFC0] shadow-xl py-1.5 z-40 text-left ${
                                openUpwards ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                              }`}
                            >
                              {isSelf ? (
                                <button
                                  type="button"
                                  role="menuitem"
                                  onClick={() => {
                                    setOpenMenuId(null);
                                    onNavigate('profile');
                                  }}
                                  className="w-full px-3.5 py-2 text-xs font-medium text-[#0B3B3C] hover:bg-[#F2EDE4] flex items-center gap-2 cursor-pointer transition-colors"
                                >
                                  Đổi mật khẩu của tôi
                                </button>
                              ) : (
                                <>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setConfirmAction({ type: 'lock', account: acc });
                                    }}
                                    className={`w-full px-3.5 py-2 text-xs font-medium flex items-center gap-2 cursor-pointer transition-colors ${
                                      isLocked
                                        ? 'text-[#0B5A48] hover:bg-[#E6F4EE]'
                                        : 'text-[#BE314F] hover:bg-[#FBECEF]'
                                    }`}
                                  >
                                    {isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                                  </button>
                                  <button
                                    type="button"
                                    role="menuitem"
                                    onClick={() => {
                                      setOpenMenuId(null);
                                      setConfirmAction({ type: 'reset', account: acc });
                                    }}
                                    className="w-full px-3.5 py-2 text-xs font-medium text-[#44403C] hover:bg-[#F2EDE4] flex items-center gap-2 cursor-pointer transition-colors"
                                  >
                                    Đặt lại mật khẩu
                                  </button>
                                </>
                              )}
                            </div>
                          )}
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

function HeroCard({
  user,
  isAdmin,
  totalCount,
  activeCount,
  loading,
  onNavigate,
}: {
  user: MeResponse;
  isAdmin: boolean;
  totalCount: number;
  activeCount: number;
  loading: boolean;
  onNavigate: (section: NavSection) => void;
}) {
  const [imgError, setImgError] = useState(false);

  return (
    <div className="xl:col-span-5 rounded-2xl bg-[#092E2F] border border-[#092E2F] p-6 sm:p-7 text-white relative overflow-hidden flex flex-col justify-between gap-7">
      {/* Twilight Luxury High-Rise Apartment Tower Photo */}
      {!imgError && (
        <img
          src="/images/banner-overview.jpg"
          alt=""
          aria-hidden="true"
          onError={() => setImgError(true)}
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
        />
      )}

      {/* Smooth Left-to-Right Emerald Gradient Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(95deg, #092E2F 36%, rgba(9, 46, 47, 0.88) 54%, rgba(9, 46, 47, 0.30) 76%, rgba(9, 46, 47, 0.08) 100%)',
        }}
      />

      <div className="relative z-10 space-y-4">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#C9A25B]/45 bg-[#0B3B3C]/65 backdrop-blur-sm px-3 py-1 font-mono text-xs font-semibold text-[#E8CF98]">
          <span>{user.maTV}</span>
          <span className="text-[#C9A25B]">•</span>
          <span className="font-sans">{VAI_TRO_LABELS[user.vaiTro]}</span>
        </span>

        <div>
          <h2 className="text-2xl sm:text-[26px] font-bold tracking-tight leading-snug drop-shadow-sm">
            Xin chào, {user.hoTen}
          </h2>
          <p className="text-xs sm:text-sm text-white/80 mt-1 font-mono">@{user.tenDangNhap}</p>
        </div>

        {isAdmin ? (
          <div className="pt-2">
            <div className="text-xs font-medium uppercase tracking-wider text-white/75">
              Tổng tài khoản BQT
            </div>
            {loading ? (
              <div className="mt-2 h-11 w-28 animate-pulse rounded-lg bg-white/15" />
            ) : (
              <div className="mt-1.5 flex flex-wrap items-baseline gap-3">
                <span className="font-mono text-4xl sm:text-5xl font-bold tracking-tight text-white">
                  {totalCount}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#0B3B3C]/60 backdrop-blur-sm border border-emerald-300/35 px-2.5 py-0.5 text-xs font-medium text-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-300" />
                  <span className="font-mono">{activeCount}</span> đang hoạt động
                </span>
              </div>
            )}
          </div>
        ) : (
          <p className="text-sm text-white/85 leading-relaxed max-w-md pt-1">
            Cổng làm việc nội bộ dành cho thành viên Ban Quản trị chung cư BlueMoon.
          </p>
        )}
      </div>

      <div className="relative z-10 flex flex-wrap items-center gap-2.5">
        {isAdmin && (
          <button
            type="button"
            onClick={() => onNavigate('accounts')}
            className="rounded-xl border border-white/25 backdrop-blur-md bg-white/10 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-semibold text-white transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] cursor-pointer"
          >
            Quản lý tài khoản BQT
          </button>
        )}
        <button
          type="button"
          onClick={() => onNavigate('profile')}
          className="rounded-xl border border-white/25 backdrop-blur-md bg-white/10 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97] cursor-pointer"
        >
          Hồ sơ &amp; Đổi mật khẩu
        </button>
      </div>
    </div>
  );
}

function RoleDonutChart({
  accounts,
  totalCount,
}: {
  accounts: AccountResponse[];
  totalCount: number;
}) {
  const radius = 62;
  const circumference = 2 * Math.PI * radius;

  let cumulativeOffset = 0;
  const segments = ROLE_ORDER.map((role) => {
    const count = accounts.filter((a) => a.vaiTro === role).length;
    const fraction = totalCount > 0 ? count / totalCount : 0;
    const length = fraction * circumference;
    const segment = {
      role,
      count,
      length,
      offset: cumulativeOffset,
      color: VAI_TRO_CHART_COLORS[role],
    };
    cumulativeOffset += length;
    return segment;
  });

  return (
    <div className="relative h-44 w-44 shrink-0 flex items-center justify-center">
      <svg viewBox="0 0 180 180" className="h-full w-full -rotate-90">
        <circle
          cx="90"
          cy="90"
          r={radius}
          fill="none"
          stroke="#E6DFD3"
          strokeWidth="22"
        />
        {segments.map(
          (seg) =>
            seg.count > 0 && (
              <circle
                key={seg.role}
                cx="90"
                cy="90"
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth="22"
                strokeDasharray={`${seg.length} ${circumference}`}
                strokeDashoffset={-seg.offset}
                strokeLinecap="butt"
              />
            ),
        )}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
        <span className="font-mono text-2xl font-bold text-[#0B3B3C] leading-none">
          {totalCount}
        </span>
        <span className="text-[11px] font-medium text-[#78716C] mt-1">Thành viên</span>
      </div>
    </div>
  );
}

function StatusCard({
  label,
  value,
  loading,
  borderClass,
  valueClass,
}: {
  label: string;
  value: number;
  loading: boolean;
  borderClass: string;
  valueClass: string;
}) {
  return (
    <div
      className={`rounded-xl border-l-4 px-4 py-3 flex items-center justify-between gap-3 transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-sm ${borderClass}`}
    >
      <span className="text-xs font-semibold text-[#44403C]">{label}</span>
      {loading ? (
        <Skeleton className="h-6 w-10" />
      ) : (
        <span className={`font-mono text-xl font-bold ${valueClass}`}>{value}</span>
      )}
    </div>
  );
}

function SessionRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="py-3.5 flex items-center justify-between gap-4">
      <dt className="text-[#78716C]">{label}</dt>
      <dd className={`font-medium text-[#1C1917] text-right ${mono ? 'font-mono' : ''}`}>
        {value}
      </dd>
    </div>
  );
}
