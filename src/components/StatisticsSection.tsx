import { useCallback, useEffect, useMemo, useState } from 'react';
import { feeService, paymentService, statisticsService } from '../services';
import type { DotThuResponse } from '../types/fee';
import type {
  CampaignDonationResponse,
  DebtorHouseholdResponse,
  FeeTypeStatResponse,
  MonthlyParkingRevenueResponse,
  NhomKhoanThu,
  ParkingStatsResponse,
  PeriodStatResponse,
  StatisticsDashboardResponse,
} from '../types/statistics';
import {
  HINH_THUC_TT_LABELS,
  NHOM_KHOAN_THU_BADGES,
  NHOM_KHOAN_THU_LABELS,
  TRANG_THAI_DOT_THU_BADGES,
  TRANG_THAI_DOT_THU_LABELS,
  TRANG_THAI_HO_LABELS,
  TRANG_THAI_KHOAN_THU_BADGES,
  TRANG_THAI_KHOAN_THU_LABELS,
} from '../constants/labels';
import { getBlobErrorMessage, getErrorMessage } from '../utils/error';
import { formatDate, formatDateTime, formatVnd } from '../utils/format';
import { DebtorContactModal, type DebtorContactTarget } from './modals/DebtorContactModal';
import { HouseholdDebtCollectModal } from './modals/PaymentModals';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface StatisticsSectionProps {
  canEdit: boolean;
}

type ActiveTab = 'overview' | 'parking' | 'debtors' | 'donations' | 'receipts';
type FeeGroupFilter = 'ALL' | NhomKhoanThu;

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatPaymentMethod(raw: string): string {
  return (HINH_THUC_TT_LABELS as Record<string, string>)[raw] ?? raw;
}

export function StatisticsSection({ canEdit }: StatisticsSectionProps) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>('overview');

  const [tuNgayInput, setTuNgayInput] = useState('');
  const [denNgayInput, setDenNgayInput] = useState('');
  const [appliedRange, setAppliedRange] = useState<{ tuNgay?: string; denNgay?: string }>({});
  const [activePreset, setActivePreset] = useState<
    'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'THIS_YEAR' | 'CUSTOM'
  >('ALL');

  const [dashboard, setDashboard] = useState<StatisticsDashboardResponse | null>(null);
  const [parkingStats, setParkingStats] = useState<ParkingStatsResponse | null>(null);
  const [periods, setPeriods] = useState<DotThuResponse[]>([]);
  const [debtors, setDebtors] = useState<DebtorHouseholdResponse[]>([]);
  const [donations, setDonations] = useState<CampaignDonationResponse[]>([]);

  const [loadingDashboard, setLoadingDashboard] = useState(true);
  const [loadingDebtors, setLoadingDebtors] = useState(true);
  const [loadingDonations, setLoadingDonations] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [feeGroupFilter, setFeeGroupFilter] = useState<FeeGroupFilter>('ALL');

  const [debtorPeriod, setDebtorPeriod] = useState('');
  const [debtorKeyword, setDebtorKeyword] = useState('');
  const [exportingExcel, setExportingExcel] = useState(false);

  const [selectedFundType, setSelectedFundType] = useState('');
  const [selectedCampaign, setSelectedCampaign] = useState('');
  const [donationKeyword, setDonationKeyword] = useState('');

  const [selectedMaHGD, setSelectedMaHGD] = useState<string | null>(null);
  const [contactTarget, setContactTarget] = useState<DebtorContactTarget | null>(null);
  const [manualReceiptCode, setManualReceiptCode] = useState('');
  const [pdfLoadingKey, setPdfLoadingKey] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoadingDashboard(true);
    setError(null);
    try {
      const [dashRes, periodsRes, parkingRes] = await Promise.all([
        statisticsService.getDashboard(appliedRange),
        feeService.listPeriods().catch(() => [] as DotThuResponse[]),
        statisticsService.getParkingStats(appliedRange).catch(() => null),
      ]);
      setDashboard(dashRes);
      setPeriods(periodsRes);
      setParkingStats(parkingRes);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoadingDashboard(false);
    }
  }, [appliedRange, toast]);

  const loadDebtors = useCallback(async () => {
    setLoadingDebtors(true);
    try {
      const list = await statisticsService.listDebtors({
        maDT: debtorPeriod || undefined,
        tuNgay: appliedRange.tuNgay,
        denNgay: appliedRange.denNgay,
      });
      setDebtors(list);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingDebtors(false);
    }
  }, [debtorPeriod, appliedRange, toast]);

  const loadDonations = useCallback(async () => {
    setLoadingDonations(true);
    try {
      const list = await statisticsService.listCampaignDonations({
        maDT: selectedCampaign || undefined,
        maLKT: selectedFundType || undefined,
        tuNgay: appliedRange.tuNgay,
        denNgay: appliedRange.denNgay,
      });
      setDonations(list);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingDonations(false);
    }
  }, [selectedCampaign, selectedFundType, appliedRange, toast]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    void loadDebtors();
  }, [loadDebtors]);

  useEffect(() => {
    void loadDonations();
  }, [loadDonations]);

  function applyPreset(preset: 'ALL' | 'THIS_MONTH' | 'LAST_MONTH' | 'THIS_YEAR') {
    const now = new Date();
    setActivePreset(preset);
    if (preset === 'ALL') {
      setTuNgayInput('');
      setDenNgayInput('');
      setAppliedRange({});
      return;
    }
    if (preset === 'THIS_MONTH') {
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      const s = toIsoDate(start);
      const e = toIsoDate(end);
      setTuNgayInput(s);
      setDenNgayInput(e);
      setAppliedRange({ tuNgay: s, denNgay: e });
      return;
    }
    if (preset === 'LAST_MONTH') {
      const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
      const end = new Date(now.getFullYear(), now.getMonth(), 0);
      const s = toIsoDate(start);
      const e = toIsoDate(end);
      setTuNgayInput(s);
      setDenNgayInput(e);
      setAppliedRange({ tuNgay: s, denNgay: e });
      return;
    }
    const start = new Date(now.getFullYear(), 0, 1);
    const end = new Date(now.getFullYear(), 11, 31);
    const s = toIsoDate(start);
    const e = toIsoDate(end);
    setTuNgayInput(s);
    setDenNgayInput(e);
    setAppliedRange({ tuNgay: s, denNgay: e });
  }

  function handleApplyCustomDates() {
    if (tuNgayInput && denNgayInput && denNgayInput < tuNgayInput) {
      toast.error('Đến ngày phải sau hoặc bằng từ ngày');
      return;
    }
    setActivePreset(tuNgayInput || denNgayInput ? 'CUSTOM' : 'ALL');
    setAppliedRange({
      tuNgay: tuNgayInput || undefined,
      denNgay: denNgayInput || undefined,
    });
  }

  async function handleExportDebtorsExcel() {
    if (exportingExcel) return;
    setExportingExcel(true);
    try {
      await statisticsService.exportDebtorsExcel({
        maDT: debtorPeriod || undefined,
        keyword: debtorKeyword.trim() || undefined,
        tuNgay: appliedRange.tuNgay,
        denNgay: appliedRange.denNgay,
      });
      toast.success('Đã xuất danh sách hộ còn nợ ra tệp Excel');
    } catch (err) {
      toast.error(await getBlobErrorMessage(err));
    } finally {
      setExportingExcel(false);
    }
  }

  async function handleReceiptPdf(maTT: string, mode: 'open' | 'download') {
    const code = maTT.trim().toUpperCase();
    if (!code || pdfLoadingKey) return;
    const key = `${mode}:${code}`;
    setPdfLoadingKey(key);
    try {
      if (mode === 'open') {
        await paymentService.openReceiptPdf(code);
      } else {
        await paymentService.downloadReceiptPdf(code);
        toast.success(`Đã tải phiếu thu PDF (${code})`);
      }
    } catch (err) {
      toast.error(await getBlobErrorMessage(err, `Không thể tải phiếu thu PDF (${code})`));
    } finally {
      setPdfLoadingKey(null);
    }
  }

  const filteredFeeTypes = useMemo(() => {
    const items = dashboard?.thuTheoKhoan ?? [];
    if (feeGroupFilter === 'ALL') return items;
    return items.filter((item) => item.nhomKhoanThu === feeGroupFilter);
  }, [dashboard, feeGroupFilter]);

  const filteredDebtors = useMemo(() => {
    const q = normalizeText(debtorKeyword);
    if (!q) return debtors;
    return debtors.filter((d) => {
      const hay = normalizeText(
        `${d.maHGD} ${d.tenHo} ${d.soCanHo} ${d.maCanHo} ${d.tenChuHo ?? ''} ${d.soDienThoaiChuHo ?? ''} ${d.cacKyNo} ${d.cacKhoanNo ?? ''}`,
      );
      return hay.includes(q);
    });
  }, [debtors, debtorKeyword]);

  const filteredDebtorsTotal = useMemo(
    () => filteredDebtors.reduce((sum, d) => sum + (d.tongNo ?? 0), 0),
    [filteredDebtors],
  );

  const voluntaryFundTypes = useMemo(
    () => (dashboard?.thuTheoKhoan ?? []).filter((f) => f.loaiThu === 'TU_NGUYEN'),
    [dashboard],
  );

  const visibleCampaignsForSidebar = useMemo(() => {
    const list = dashboard?.theoDotDongGop ?? [];
    if (!selectedFundType) return list;
    return list.filter((c) => c.maLKT === selectedFundType);
  }, [dashboard, selectedFundType]);

  const filteredDonations = useMemo(() => {
    const q = normalizeText(donationKeyword);
    if (!q) return donations;
    return donations.filter((d) =>
      normalizeText(
        `${d.maHGD} ${d.tenHo} ${d.soCanHo} ${d.tenChuHo ?? ''} ${d.soDienThoaiChuHo ?? ''} ${d.tenDotThu} ${d.tenLKT ?? ''} ${d.maTT}`,
      ).includes(q),
    );
  }, [donations, donationKeyword]);

  const filteredDonationsTotal = useMemo(
    () => filteredDonations.reduce((sum, d) => sum + (d.soTien ?? 0), 0),
    [filteredDonations],
  );

  const filteredDonorHouseholdCount = useMemo(
    () => new Set(filteredDonations.map((d) => d.maHGD)).size,
    [filteredDonations],
  );

  const tongThu = dashboard?.tongThu ?? 0;
  const tongDoanhThuBQT = dashboard?.tongDoanhThuBQT ?? dashboard?.tongThuPhiBatBuoc ?? 0;
  const tongThuHo = dashboard?.tongThuHo ?? 0;
  const tongThuGop = dashboard?.tongThuDongGop ?? 0;
  const tongPhaiThu = dashboard?.tongPhaiThu ?? 0;
  const tongPhaiThuBQT = dashboard?.tongPhaiThuBQT ?? tongPhaiThu;
  const tongPhaiThuHo = dashboard?.tongPhaiThuHo ?? 0;
  const tongNo = dashboard?.tongNo ?? 0;
  const tongNoBQT = dashboard?.tongNoBQT ?? tongNo;
  const tongNoThuHo = dashboard?.tongNoThuHo ?? 0;
  const soHoConNo = dashboard?.soHoConNo ?? 0;
  const soHoDangO = dashboard?.soHoDangO ?? 0;
  const soPhieuThu = dashboard?.soPhieuThu ?? 0;

  const mandatorySettledRatio =
    tongPhaiThu > 0
      ? Math.min(100, Math.max(0, Math.round(((tongPhaiThu - tongNo) / tongPhaiThu) * 1000) / 10))
      : 0;

  const hasDateFilter = Boolean(appliedRange.tuNgay || appliedRange.denNgay);
  const todayIso = toIsoDate(new Date());

  const periodOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of periods) {
      map.set(p.maDT, `${p.kyThu} (${p.maDT})`);
    }
    for (const p of dashboard?.theoKy ?? []) {
      if (!map.has(p.maDT)) {
        map.set(p.maDT, `${p.kyThu} (${p.maDT})`);
      }
    }
    return Array.from(map.entries()).map(([maDT, label]) => ({ maDT, label }));
  }, [periods, dashboard]);

  return (
    <div className="space-y-5">
      {/* Compact Page Header */}
      <header className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] border-l-4 border-l-[#092E2F] px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-[#092E2F] text-[#F4DDA9] flex items-center justify-center shrink-0">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 13.125C3 12.504 3.504 12 4.125 12h2.25c.621 0 1.125.504 1.125 1.125v6.75C7.5 20.496 6.996 21 6.375 21h-2.25A1.125 1.125 0 013 19.875v-6.75zM9.75 8.625c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125v11.25c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V8.625zM16.5 4.125c0-.621.504-1.125 1.125-1.125h2.25C20.496 3 21 3.504 21 4.125v15.75c0 .621-.504 1.125-1.125 1.125h-2.25a1.125 1.125 0 01-1.125-1.125V4.125z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#092E2F]">
              Thống kê Tài chính &amp; Công nợ
            </h2>
            <p className="text-xs text-[#57534E] truncate">
              Tổng hợp thực thu, công nợ theo khoản &amp; kỳ tháng, người quyên góp quỹ và xuất Excel hộ nợ
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={exportingExcel}
            onClick={() => void handleExportDebtorsExcel()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#092E2F] disabled:opacity-60 cursor-pointer transition-colors"
          >
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3"
              />
            </svg>
            <span>{exportingExcel ? 'Đang xuất...' : 'Xuất Excel hộ nợ'}</span>
          </button>
          <button
            type="button"
            disabled={loadingDashboard || loadingDebtors || loadingDonations}
            onClick={() => {
              void loadDashboard();
              void loadDebtors();
              void loadDonations();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#44403C] disabled:opacity-60 cursor-pointer transition-colors"
          >
            <svg
              className={`h-4 w-4 ${loadingDashboard || loadingDebtors || loadingDonations ? 'animate-spin' : ''}`}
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
            <span>Làm mới</span>
          </button>
        </div>
      </header>

      {/* Date Range Filter for Collection Figures */}
      <section className="rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] px-4 sm:px-5 py-3.5 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[#092E2F] mr-1">
            Kỳ thống kê:
          </span>
          {(
            [
              { id: 'ALL', label: 'Toàn thời gian' },
              { id: 'THIS_MONTH', label: 'Tháng này' },
              { id: 'LAST_MONTH', label: 'Tháng trước' },
              { id: 'THIS_YEAR', label: 'Năm nay' },
            ] as const
          ).map((preset) => {
            const isSelected = activePreset === preset.id;
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() => applyPreset(preset.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium cursor-pointer transition-colors ${
                  isSelected
                    ? 'bg-[#0B3B3C] text-white font-semibold'
                    : 'border border-[#D8CFC0] bg-[#F2EDE4] text-[#44403C] hover:bg-[#E6DFD3]'
                }`}
              >
                {preset.label}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs text-[#57534E]">
            <span>Từ</span>
            <input
              type="date"
              value={tuNgayInput}
              onChange={(e) => setTuNgayInput(e.target.value)}
              className="rounded-xl border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>
          <div className="inline-flex items-center gap-1.5 text-xs text-[#57534E]">
            <span>Đến</span>
            <input
              type="date"
              min={tuNgayInput || undefined}
              value={denNgayInput}
              onChange={(e) => setDenNgayInput(e.target.value)}
              className="rounded-xl border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={handleApplyCustomDates}
            className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
          >
            Lọc ngày thu
          </button>
          {hasDateFilter && (
            <button
              type="button"
              onClick={() => applyPreset('ALL')}
              className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3 py-1.5 text-xs font-medium text-[#57534E] cursor-pointer"
            >
              Bỏ lọc
            </button>
          )}
        </div>
      </section>

      {hasDateFilter && (
        <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3] px-4 py-2.5 text-xs text-[#8F6820] flex flex-wrap items-center justify-between gap-2">
          <span>
            Đang lọc toàn bộ số liệu <strong>thực thu, phát sinh, công nợ &amp; hộ còn nợ</strong>{' '}
            theo khoảng thời gian:{' '}
            <strong className="font-mono">
              {appliedRange.tuNgay ? formatDate(appliedRange.tuNgay) : 'Đầu kỳ'} →{' '}
              {appliedRange.denNgay ? formatDate(appliedRange.denNgay) : 'Hiện tại'}
            </strong>
            .
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FBECEF] border border-[#F1C4CC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm font-medium text-[#BE314F]">{error}</p>
          <button
            type="button"
            onClick={() => void loadDashboard()}
            className="rounded-full bg-[#BE314F] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* KPI Cards */}
      <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#B3DEC9] bg-[#E6F4EE] p-5 text-[#0B5A48]">
          <div className="text-xs font-bold text-[#44403C]">
            {hasDateFilter ? 'Doanh thu BQT (trong kỳ lọc)' : 'Doanh thu BQT lũy kế'}
          </div>
          {loadingDashboard ? (
            <Skeleton className="mt-2 h-8 w-36" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold truncate">
              {formatVnd(tongDoanhThuBQT)}
            </div>
          )}
          <div className="mt-2 pt-2 border-t border-[#B3DEC9]/70 flex flex-wrap items-center justify-between gap-1 text-[11px] text-[#092E2F]">
            <span>Dịch vụ · Quản lý · Gửi xe</span>
            <span className="font-mono font-semibold">Tổng thu: {formatVnd(tongThu)}</span>
          </div>
        </div>

        <div className="rounded-2xl border border-[#C5D3EB] bg-[#EBF0F8] p-5 text-[#1E3A6D]">
          <div className="text-xs font-bold text-[#44403C]">
            {hasDateFilter ? 'Tiền thu hộ (trong kỳ lọc)' : 'Tiền thu hộ (chuyển công ty DV)'}
          </div>
          {loadingDashboard ? (
            <Skeleton className="mt-2 h-8 w-36" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold truncate">{formatVnd(tongThuHo)}</div>
          )}
          <div className="mt-2 pt-2 border-t border-[#C5D3EB]/80 flex flex-wrap items-center justify-between gap-1 text-[11px] font-medium">
            <span>Phát sinh: {formatVnd(tongPhaiThuHo)}</span>
            <span className={tongNoThuHo > 0 ? 'text-[#BE314F] font-semibold' : ''}>
              Còn nợ: {formatVnd(tongNoThuHo)}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setActiveTab('debtors')}
          className="text-left rounded-2xl border border-[#F1C4CC] bg-[#FBECEF] p-5 text-[#BE314F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="text-xs font-bold text-[#44403C]">
            {hasDateFilter ? 'Tổng công nợ (trong kỳ lọc)' : 'Tổng công nợ hiện tại'}
          </div>
          {loadingDashboard ? (
            <Skeleton className="mt-2 h-8 w-36" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold truncate">{formatVnd(tongNo)}</div>
          )}
          <div className="mt-2 pt-2 border-t border-[#F1C4CC]/80 flex items-center justify-between text-[11px] font-medium">
            <span>
              {soHoConNo} hộ còn nợ / {soHoDangO} hộ ({mandatorySettledRatio}% thu)
            </span>
            <span>Xem hộ nợ →</span>
          </div>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('receipts')}
          className="text-left rounded-2xl border border-[#F2D69E] bg-[#FDF4E3] p-5 text-[#8F6820] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md"
        >
          <div className="text-xs font-bold text-[#44403C]">Quỹ tự nguyện &amp; Phiếu thu</div>
          {loadingDashboard ? (
            <Skeleton className="mt-2 h-8 w-32" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold truncate">
              {formatVnd(tongThuGop)}
            </div>
          )}
          <div className="mt-2 pt-2 border-t border-[#F2D69E]/80 flex items-center justify-between text-[11px] font-medium">
            <span>{soPhieuThu} phiếu thu hiệu lực</span>
            <span>Phiếu thu PDF →</span>
          </div>
        </button>
      </section>

      {/* Section Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1">
        {(
          [
            { id: 'overview', label: 'Thu theo khoản & Kỳ thu' },
            {
              id: 'parking',
              label: `Thống kê Gửi xe (${parkingStats?.tongXeDangGui ?? 0} xe)`,
            },
            { id: 'debtors', label: `Danh sách hộ còn nợ (${debtors.length})` },
            {
              id: 'donations',
              label: `Quỹ & Người quyên góp (${dashboard?.theoDotDongGop.length ?? 0})`,
            },
            {
              id: 'receipts',
              label: `Phiếu thu gần đây (${dashboard?.phieuThuGanDay.length ?? 0})`,
            },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-4 py-1.5 text-xs sm:text-sm cursor-pointer transition-colors ${
              activeTab === tab.id
                ? 'bg-[#092E2F] text-[#F4DDA9] font-bold shadow-sm'
                : 'text-[#44403C] hover:text-[#092E2F] font-medium'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: Charts + Fee Breakdown + Monthly Periods + Voluntary Campaigns */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          {/* Interactive Visual Charts Row */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
            <RevenueDonutChart
              items={dashboard?.thuTheoKhoan ?? []}
              totalCollected={tongThu}
              loading={loadingDashboard}
            />
            <MonthlyComparisonChart
              periods={dashboard?.theoKy ?? []}
              loading={loadingDashboard}
            />
          </div>

          {/* Thu theo khoản (#28: tách riêng Doanh thu BQT với Khoản thu hộ chuyển công ty dịch vụ) */}
          <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#092E2F]">
                    Thống kê Thu &amp; Dư nợ theo từng Khoản thu
                  </h3>
                  <p className="text-xs text-[#57534E] mt-0.5">
                    Tách riêng <strong>Doanh thu BQT</strong> (dịch vụ, quản lý, gửi xe) khỏi{' '}
                    <strong>Tiền thu hộ</strong> (điện, nước, internet chuyển lại công ty dịch vụ)
                  </p>
                </div>

                <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1">
                  {(
                    [
                      { id: 'ALL', label: 'Tất cả' },
                      { id: 'DOANH_THU_BQT', label: 'Doanh thu BQT' },
                      { id: 'THU_HO', label: 'Thu hộ dịch vụ' },
                      { id: 'TU_NGUYEN', label: 'Quỹ tự nguyện' },
                    ] as const
                  ).map((pill) => (
                    <button
                      key={pill.id}
                      type="button"
                      onClick={() => setFeeGroupFilter(pill.id)}
                      className={`rounded-full px-3 py-1 text-xs cursor-pointer transition-colors ${
                        feeGroupFilter === pill.id
                          ? 'bg-[#0B3B3C] text-white font-semibold'
                          : 'text-[#44403C] hover:text-[#092E2F] font-medium'
                      }`}
                    >
                      {pill.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="rounded-xl border border-[#B3DEC9] bg-[#E6F4EE]/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#0B5A48]">Doanh thu BQT</div>
                    <div className="text-[11px] text-[#44403C]">
                      Phải thu {formatVnd(tongPhaiThuBQT)} · Nợ {formatVnd(tongNoBQT)}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-[#0B5A48] whitespace-nowrap">
                    {formatVnd(tongDoanhThuBQT)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#C5D3EB] bg-[#EBF0F8]/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#1E3A6D]">Thu hộ (chuyển công ty DV)</div>
                    <div className="text-[11px] text-[#44403C]">
                      Phải thu {formatVnd(tongPhaiThuHo)} · Nợ {formatVnd(tongNoThuHo)}
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-[#1E3A6D] whitespace-nowrap">
                    {formatVnd(tongThuHo)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3]/70 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                  <div>
                    <div className="font-bold text-[#8F6820]">Quỹ đóng góp tự nguyện</div>
                    <div className="text-[11px] text-[#44403C]">
                      Không tính vào công nợ bắt buộc
                    </div>
                  </div>
                  <div className="font-mono text-sm font-bold text-[#8F6820] whitespace-nowrap">
                    {formatVnd(tongThuGop)}
                  </div>
                </div>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-[#E2DACB] text-sm">
                <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                  <tr>
                    <th className="px-4 py-3.5">Khoản thu</th>
                    <th className="px-3 py-3.5">Phân loại</th>
                    <th className="px-3 py-3.5 text-right">Tổng phải thu</th>
                    <th className="px-3 py-3.5 text-right">Đã thực thu</th>
                    <th className="px-3 py-3.5 text-right">
                      {hasDateFilter ? 'Dư nợ (kỳ lọc)' : 'Dư nợ hiện tại'}
                    </th>
                    <th className="px-4 py-3.5 w-52">Tỷ trọng / Tiến độ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {loadingDashboard ? (
                    <TableSkeletonRows rows={5} cols={6} />
                  ) : filteredFeeTypes.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8">
                        <EmptyState
                          title="Chưa có dữ liệu khoản thu"
                          description="Các khoản thu phát sinh hoặc đóng góp sẽ hiển thị chi tiết tại đây."
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredFeeTypes.map((item) => {
                      const isMandatory = item.loaiThu === 'BAT_BUOC';
                      const shareOfCollected =
                        tongThu > 0 ? Math.round((item.tongDaThu / tongThu) * 1000) / 10 : 0;
                      const paidProgress =
                        isMandatory && item.tongPhaiThu > 0
                          ? Math.min(
                              100,
                              Math.round(
                                ((item.tongPhaiThu - item.tongConNo) / item.tongPhaiThu) * 1000,
                              ) / 10,
                            )
                          : null;

                      return (
                        <tr
                          key={item.maLKT}
                          className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                        >
                          <td className="px-4 py-3.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="font-semibold text-[#092E2F]">{item.tenLKT}</span>
                              {item.trangThai === 'NGUNG' && (
                                <span
                                  className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${TRANG_THAI_KHOAN_THU_BADGES.NGUNG}`}
                                >
                                  {TRANG_THAI_KHOAN_THU_LABELS.NGUNG}
                                </span>
                              )}
                            </div>
                            <div className="font-mono text-xs text-[#78716C]">{item.maLKT}</div>
                          </td>
                          <td className="px-3 py-3.5 whitespace-nowrap">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                NHOM_KHOAN_THU_BADGES[item.nhomKhoanThu] ??
                                'bg-[#F2EDE4] text-[#57534E] border-[#D8CFC0]'
                              }`}
                            >
                              {NHOM_KHOAN_THU_LABELS[item.nhomKhoanThu] ?? item.loaiThu}
                            </span>
                          </td>
                          <td className="px-3 py-3.5 text-right font-mono whitespace-nowrap">
                            {isMandatory ? formatVnd(item.tongPhaiThu) : '—'}
                          </td>
                          <td className="px-3 py-3.5 text-right font-mono font-bold text-[#0B5A48] whitespace-nowrap">
                            {formatVnd(item.tongDaThu)}
                          </td>
                          <td className="px-3 py-3.5 text-right font-mono whitespace-nowrap">
                            {isMandatory ? (
                              <span
                                className={
                                  item.tongConNo > 0
                                    ? 'font-bold text-[#BE314F]'
                                    : 'text-[#0B5A48] font-medium'
                                }
                              >
                                {formatVnd(item.tongConNo)}
                              </span>
                            ) : (
                              '—'
                            )}
                          </td>
                          <td className="px-4 py-3.5">
                            <div className="space-y-1">
                              <div className="flex items-center justify-between text-[11px] text-[#57534E]">
                                <span>{shareOfCollected}% tổng thu</span>
                                {paidProgress !== null && (
                                  <span className="font-mono font-semibold text-[#092E2F]">
                                    Đạt {paidProgress}%
                                  </span>
                                )}
                              </div>
                              <div className="h-2 w-full rounded-full bg-[#E5DEC9] overflow-hidden">
                                <div
                                  className={`h-full rounded-full ${
                                    item.nhomKhoanThu === 'THU_HO'
                                      ? 'bg-[#1E3A6D]'
                                      : isMandatory
                                        ? 'bg-[#0B5A48]'
                                        : 'bg-[#C9A25B]'
                                  }`}
                                  style={{
                                    width: `${paidProgress !== null ? paidProgress : Math.min(100, shareOfCollected)}%`,
                                  }}
                                />
                              </div>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {!loadingDashboard && filteredFeeTypes.length > 0 && (
                  <tfoot className="bg-[#F2EDE4] border-t-2 border-[#D8CFC0] font-semibold text-xs text-[#092E2F]">
                    <tr>
                      <td colSpan={2} className="px-4 py-3 uppercase tracking-wider">
                        Tổng cộng ({filteredFeeTypes.length} khoản)
                      </td>
                      <td className="px-3 py-3 text-right font-mono">
                        {formatVnd(
                          filteredFeeTypes.reduce((sum, i) => sum + (i.tongPhaiThu ?? 0), 0),
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-[#0B5A48] font-bold">
                        {formatVnd(
                          filteredFeeTypes.reduce((sum, i) => sum + (i.tongDaThu ?? 0), 0),
                        )}
                      </td>
                      <td className="px-3 py-3 text-right font-mono text-[#BE314F] font-bold">
                        {formatVnd(
                          filteredFeeTypes.reduce((sum, i) => sum + (i.tongConNo ?? 0), 0),
                        )}
                      </td>
                      <td className="px-4 py-3" />
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>
          </section>

          {/* 2-Column: Theo Kỳ thu phí tháng & Theo Đợt đóng góp tự nguyện */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
            <section className="xl:col-span-7 rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] overflow-hidden">
              <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4">
                <h3 className="text-base font-bold text-[#092E2F]">
                  Tiến độ thu phí theo Kỳ tháng
                </h3>
                <p className="text-xs text-[#57534E] mt-0.5">
                  So sánh phát sinh, đã thu và dư nợ còn lại của từng đợt thu phí hàng tháng
                </p>
              </div>

              <div className="p-5 space-y-4">
                {loadingDashboard ? (
                  <div className="space-y-3">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                  </div>
                ) : (dashboard?.theoKy.length ?? 0) === 0 ? (
                  <EmptyState
                    title="Chưa có kỳ thu phí tháng"
                    description="Khi kế toán mở kỳ thu và phát hành thông báo, tiến độ từng tháng sẽ hiển thị tại đây."
                  />
                ) : (
                  dashboard!.theoKy.map((ky) => {
                    const rate =
                      ky.tongPhaiThu > 0
                        ? Math.min(100, Math.round((ky.tongDaThu / ky.tongPhaiThu) * 1000) / 10)
                        : 0;
                    return (
                      <div
                        key={ky.maDT}
                        className="rounded-xl border border-[#E2DACB] bg-white p-4 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-[#092E2F]">
                              Kỳ {ky.kyThu}
                            </span>
                            <span className="font-mono text-xs text-[#78716C]">({ky.maDT})</span>
                            <span
                              className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                TRANG_THAI_DOT_THU_BADGES[ky.trangThai] ?? ''
                              }`}
                            >
                              {TRANG_THAI_DOT_THU_LABELS[ky.trangThai] ?? ky.trangThai}
                            </span>
                          </div>
                          <div className="text-xs text-[#57534E]">
                            {ky.soHoPhatHanh} hộ phát hành ·{' '}
                            <span
                              className={
                                ky.soHoConNo > 0
                                  ? 'font-semibold text-[#BE314F]'
                                  : 'font-semibold text-[#0B5A48]'
                              }
                            >
                              {ky.soHoConNo} hộ còn nợ
                            </span>
                          </div>
                        </div>

                        <div className="h-2.5 w-full rounded-full bg-[#FBECEF] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#0B5A48] transition-all duration-300"
                            style={{ width: `${rate}%` }}
                          />
                        </div>

                        <div className="grid grid-cols-3 gap-2 text-xs pt-0.5">
                          <div>
                            <span className="text-[#78716C]">Phát sinh: </span>
                            <span className="font-mono font-semibold text-[#1C1917]">
                              {formatVnd(ky.tongPhaiThu)}
                            </span>
                          </div>
                          <div>
                            <span className="text-[#78716C]">Đã thu: </span>
                            <span className="font-mono font-semibold text-[#0B5A48]">
                              {formatVnd(ky.tongDaThu)} ({rate}%)
                            </span>
                          </div>
                          <div className="text-right">
                            <span className="text-[#78716C]">Còn nợ: </span>
                            <span
                              className={`font-mono font-bold ${
                                ky.tongConNo > 0 ? 'text-[#BE314F]' : 'text-[#0B5A48]'
                              }`}
                            >
                              {formatVnd(ky.tongConNo)}
                            </span>
                          </div>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </section>

            <section className="xl:col-span-5 rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] overflow-hidden">
              <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4">
                <h3 className="text-base font-bold text-[#092E2F]">
                  Kết quả các Đợt vận động đóng góp
                </h3>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Số hộ hưởng ứng và tổng tiền quyên góp của từng đợt quỹ
                </p>
              </div>

              <div className="p-5 space-y-3.5">
                {loadingDashboard ? (
                  <div className="space-y-3">
                    <Skeleton className="h-20 w-full" />
                    <Skeleton className="h-20 w-full" />
                  </div>
                ) : (dashboard?.theoDotDongGop.length ?? 0) === 0 ? (
                  <EmptyState
                    title="Chưa có đợt vận động đóng góp"
                    description="Các đợt vận động quỹ tự nguyện sẽ được thống kê tại đây."
                  />
                ) : (
                  dashboard!.theoDotDongGop.map((camp) => (
                    <button
                      key={camp.maDT}
                      type="button"
                      onClick={() => {
                        setSelectedFundType('');
                        setSelectedCampaign(camp.maDT);
                        setActiveTab('donations');
                      }}
                      className="w-full text-left rounded-xl border border-[#F2D69E] bg-[#FDF4E3]/60 hover:bg-[#FDF4E3] p-4 space-y-2 cursor-pointer transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="font-bold text-sm text-[#092E2F]">{camp.tenDotThu}</div>
                          <div className="text-xs text-[#57534E]">
                            {camp.tenLKT ?? 'Quỹ tự nguyện'} · Hạn {formatDate(camp.hanNop)}
                          </div>
                        </div>
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium shrink-0 ${
                            TRANG_THAI_DOT_THU_BADGES[camp.trangThai] ?? ''
                          }`}
                        >
                          {TRANG_THAI_DOT_THU_LABELS[camp.trangThai] ?? camp.trangThai}
                        </span>
                      </div>

                      <div className="pt-1 flex items-center justify-between text-xs border-t border-[#F2D69E]/70">
                        <span className="text-[#57534E]">
                          <strong>{camp.soHoThamGia}</strong> hộ tham gia ({camp.soLuotDongGop}{' '}
                          lượt) · <span className="text-[#0B5A48] font-medium">Xem người góp →</span>
                        </span>
                        <span className="font-mono text-sm font-bold text-[#8F6820]">
                          {formatVnd(camp.tongThu)}
                        </span>
                      </div>
                    </button>
                  ))
                )}
              </div>
            </section>
          </div>
        </div>
      )}

      {/* TAB 1B: Thống kê Gửi xe (#30) */}
      {activeTab === 'parking' && (
        <ParkingStatisticsTab stats={parkingStats} loading={loadingDashboard} />
      )}

      {/* TAB 2: Danh sách hộ còn nợ & Xuất Excel (#17 & #29) */}
      {activeTab === 'debtors' && (
        <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <input
                type="text"
                value={debtorKeyword}
                onChange={(e) => setDebtorKeyword(e.target.value)}
                placeholder="Tìm căn hộ, chủ hộ, SĐT hoặc tên khoản nợ (xe máy, điện, nước)..."
                className="w-full sm:w-80 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
              />

              <select
                value={debtorPeriod}
                onChange={(e) => setDebtorPeriod(e.target.value)}
                className="rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
              >
                <option value="">Tất cả các kỳ còn nợ</option>
                {periodOptions.map((p) => (
                  <option key={p.maDT} value={p.maDT}>
                    Kỳ {p.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <span className="text-xs text-[#57534E]">
                Hiển thị <strong>{filteredDebtors.length}</strong> hộ · Tổng nợ:{' '}
                <strong className="font-mono text-[#BE314F]">
                  {formatVnd(filteredDebtorsTotal)}
                </strong>
              </span>
              <button
                type="button"
                disabled={exportingExcel}
                onClick={() => void handleExportDebtorsExcel()}
                className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-4 py-2 text-xs sm:text-sm font-semibold text-white disabled:opacity-60 cursor-pointer transition-colors"
              >
                {exportingExcel ? 'Đang xuất...' : 'Xuất danh sách ra Excel (.xlsx)'}
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-[#E2DACB] text-sm">
              <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                <tr>
                  <th className="px-4 py-3.5">Căn hộ</th>
                  <th className="px-3 py-3.5">Hộ gia đình</th>
                  <th className="px-3 py-3.5">Chủ hộ &amp; Liên hệ</th>
                  <th className="px-3 py-3.5">Các kỳ đang nợ</th>
                  <th className="px-3 py-3.5">Các khoản còn nợ</th>
                  <th className="px-3 py-3.5">Hạn nộp cũ nhất</th>
                  <th className="px-3 py-3.5 text-right">Tổng tiền còn nợ</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {loadingDebtors ? (
                  <TableSkeletonRows rows={5} cols={8} />
                ) : filteredDebtors.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-8">
                      <EmptyState
                        title="Không có hộ gia đình nào đang nợ"
                        description="Tất cả các hộ theo bộ lọc hiện tại đều đã hoàn thành nghĩa vụ phí bắt buộc."
                      />
                    </td>
                  </tr>
                ) : (
                  filteredDebtors.map((d) => {
                    const isOverdue = Boolean(d.hanNopCuNhat && d.hanNopCuNhat < todayIso);
                    const movedOut = d.trangThaiHo === 'DA_CHUYEN_DI';
                    return (
                      <tr
                        key={d.maHGD}
                        className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-semibold text-[#092E2F]">
                            {d.soCanHo ? `Phòng ${d.soCanHo}` : '—'}
                          </div>
                          <div className="font-mono text-xs text-[#78716C]">
                            Tầng {d.tang} · {d.maCanHo}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#1C1917]">{d.tenHo}</span>
                            {movedOut && (
                              <span className="inline-flex rounded-full border border-[#F1C4CC] bg-[#FBECEF] px-2 py-0.5 text-[10px] font-semibold text-[#BE314F]">
                                {TRANG_THAI_HO_LABELS.DA_CHUYEN_DI}
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-xs text-[#78716C]">{d.maHGD}</div>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <div className="text-sm text-[#1C1917]">{d.tenChuHo || '—'}</div>
                          <div className="font-mono text-xs text-[#78716C]">
                            {d.soDienThoaiChuHo || '—'}
                          </div>
                          {d.emailChuHo && (
                            <div className="text-[11px] text-[#57534E] truncate max-w-[180px]">
                              {d.emailChuHo}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="font-mono text-xs font-semibold text-[#092E2F]">
                            {d.cacKyNo}
                          </div>
                          <div className="text-xs text-[#78716C]">
                            {d.soKyNo} kỳ · {d.soKhoanConNo} khoản
                          </div>
                        </td>
                        <td className="px-3 py-3.5 max-w-[280px]">
                          {(d.chiTietKhoanNo?.length ?? 0) > 0 ? (
                            <div className="flex flex-wrap gap-1">
                              {d.chiTietKhoanNo.map((fee) => (
                                <span
                                  key={fee.maLKT}
                                  className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[11px] font-medium ${
                                    fee.nhomKhoanThu === 'THU_HO'
                                      ? 'border-[#C5D3EB] bg-[#EBF0F8] text-[#1E3A6D]'
                                      : 'border-[#D8CFC0] bg-[#F7F4EC] text-[#1C1917]'
                                  }`}
                                >
                                  <span>{fee.tenLKT}:</span>
                                  <span className="font-mono font-semibold">
                                    {formatVnd(fee.conNo)}
                                  </span>
                                </span>
                              ))}
                            </div>
                          ) : (
                            <span className="text-xs text-[#78716C]">{d.cacKhoanNo || '—'}</span>
                          )}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs font-medium text-[#1C1917]">
                            {formatDate(d.hanNopCuNhat)}
                          </div>
                          {isOverdue && (
                            <span className="text-[11px] font-semibold text-[#BE314F]">
                              Quá hạn
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-3.5 text-right whitespace-nowrap">
                          <span className="inline-flex rounded-full border border-[#F1C4CC] bg-[#FBECEF] px-2.5 py-0.5 font-mono text-xs font-bold text-[#BE314F]">
                            {formatVnd(d.tongNo)}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() =>
                                setContactTarget({
                                  maHGD: d.maHGD,
                                  tenHo: d.tenHo,
                                  soCanHo: d.soCanHo,
                                  tenChuHo: d.tenChuHo,
                                  soDienThoaiChuHo: d.soDienThoaiChuHo,
                                  emailChuHo: d.emailChuHo,
                                  tongNo: d.tongNo,
                                  cacKyNo: d.cacKyNo,
                                  cacKhoanNo: d.cacKhoanNo,
                                  hanNopCuNhat: d.hanNopCuNhat,
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-lg border border-[#D8CFC0] bg-white hover:bg-[#E6F4EE] hover:border-[#B3DEC9] hover:text-[#0B5A48] px-2.5 py-1.5 text-xs font-medium text-[#44403C] cursor-pointer transition-colors"
                            >
                              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                                <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                              </svg>
                              <span>Liên hệ</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setSelectedMaHGD(d.maHGD)}
                              className={`rounded-lg px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                                canEdit
                                  ? 'bg-[#0B3B3C] text-white hover:bg-[#124E4F]'
                                  : 'border border-[#D8CFC0] bg-white text-[#0B3B3C] hover:bg-[#F2EDE4]'
                              }`}
                            >
                              {canEdit ? 'Thu tiền' : 'Chi tiết'}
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
      )}

      {/* TAB 3: Quỹ & Người quyên góp (thanh dọc chọn quỹ + danh sách người đóng góp) */}
      {activeTab === 'donations' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Vertical Fund/Campaign Selector */}
          <aside className="lg:col-span-4 rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] overflow-hidden">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 py-3.5">
              <h3 className="text-sm font-bold text-[#092E2F]">Chọn Quỹ &amp; Đợt vận động</h3>
              <p className="text-[11px] text-[#57534E] mt-0.5">
                Lọc theo loại quỹ hoặc chọn từng đợt để xem danh sách cư dân quyên góp
              </p>
            </div>

            <div className="p-3 space-y-3">
              {/* Loại quỹ filter */}
              <div className="space-y-1.5">
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#78716C] px-1">
                  Lọc theo loại quỹ
                </label>
                <select
                  value={selectedFundType}
                  onChange={(e) => {
                    setSelectedFundType(e.target.value);
                    setSelectedCampaign('');
                  }}
                  className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 text-xs font-medium text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                >
                  <option value="">Tất cả loại quỹ tự nguyện</option>
                  {voluntaryFundTypes.map((f) => (
                    <option key={f.maLKT} value={f.maLKT}>
                      {f.tenLKT} ({formatVnd(f.tongDaThu)})
                    </option>
                  ))}
                </select>
              </div>

              {/* Vertical list of campaigns */}
              <div className="space-y-1.5 max-h-[520px] overflow-y-auto pr-0.5">
                <button
                  type="button"
                  onClick={() => setSelectedCampaign('')}
                  className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition-colors cursor-pointer ${
                    selectedCampaign === ''
                      ? 'border-[#092E2F] bg-[#092E2F] text-white shadow-sm'
                      : 'border-[#E2DACB] bg-white hover:bg-[#F2EDE4] text-[#1C1917]'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">
                      {selectedFundType ? 'Tất cả đợt thuộc quỹ đã chọn' : 'Tất cả các đợt đóng góp'}
                    </span>
                    <span
                      className={`font-mono text-xs font-bold ${
                        selectedCampaign === '' ? 'text-[#F4DDA9]' : 'text-[#8F6820]'
                      }`}
                    >
                      {visibleCampaignsForSidebar.length} đợt
                    </span>
                  </div>
                </button>

                {visibleCampaignsForSidebar.map((camp) => {
                  const active = selectedCampaign === camp.maDT;
                  return (
                    <button
                      key={camp.maDT}
                      type="button"
                      onClick={() => setSelectedCampaign(camp.maDT)}
                      className={`w-full text-left rounded-xl border px-3.5 py-3 space-y-1.5 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#C9A25B] bg-[#FDF4E3] ring-1 ring-[#C9A25B]'
                          : 'border-[#E2DACB] bg-white hover:bg-[#F4EFE6]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="font-bold text-xs text-[#092E2F] leading-snug">
                          {camp.tenDotThu}
                        </div>
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium shrink-0 ${
                            TRANG_THAI_DOT_THU_BADGES[camp.trangThai] ?? ''
                          }`}
                        >
                          {TRANG_THAI_DOT_THU_LABELS[camp.trangThai] ?? camp.trangThai}
                        </span>
                      </div>
                      <div className="text-[11px] text-[#57534E]">
                        {camp.tenLKT ?? 'Quỹ tự nguyện'} · {camp.kyThu}
                      </div>
                      <div className="flex items-center justify-between text-[11px] pt-1 border-t border-[#E5DEC9]/80">
                        <span className="text-[#78716C]">
                          {camp.soHoThamGia} hộ · {camp.soLuotDongGop} lượt
                        </span>
                        <span className="font-mono font-bold text-[#8F6820]">
                          {formatVnd(camp.tongThu)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Right Donor List Panel */}
          <section className="lg:col-span-8 rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-[#092E2F]">
                  Danh sách Cư dân &amp; Hộ gia đình quyên góp
                </h3>
                <p className="text-xs text-[#57534E] mt-0.5">
                  <strong>{filteredDonorHouseholdCount}</strong> hộ tham gia ·{' '}
                  <strong>{filteredDonations.length}</strong> lượt đóng góp · Tổng:{' '}
                  <strong className="font-mono text-[#8F6820]">
                    {formatVnd(filteredDonationsTotal)}
                  </strong>
                </p>
              </div>

              <input
                type="text"
                value={donationKeyword}
                onChange={(e) => setDonationKeyword(e.target.value)}
                placeholder="Tìm số phòng, tên hộ, chủ hộ, mã phiếu..."
                className="w-full sm:w-64 rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-xs text-[#1C1917] placeholder:text-[#8C8478] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>

            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-[#E2DACB] text-sm">
                <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                  <tr>
                    <th className="px-4 py-3.5">Căn hộ &amp; Hộ đóng góp</th>
                    <th className="px-3 py-3.5">Chủ hộ / SĐT</th>
                    <th className="px-3 py-3.5">Đợt / Quỹ</th>
                    <th className="px-3 py-3.5">Thời gian</th>
                    <th className="px-3 py-3.5 text-right">Số tiền góp</th>
                    <th className="px-4 py-3.5 text-right">Phiếu thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {loadingDonations ? (
                    <TableSkeletonRows rows={5} cols={6} />
                  ) : filteredDonations.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8">
                        <EmptyState
                          title="Chưa có lượt quyên góp nào"
                          description="Chọn quỹ khác ở thanh bên trái hoặc thu tiền đóng góp tại mục Thu tiền & Công nợ."
                        />
                      </td>
                    </tr>
                  ) : (
                    filteredDonations.map((dg) => (
                      <tr
                        key={dg.maDG}
                        className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#092E2F]">
                            {dg.soCanHo ? `Phòng ${dg.soCanHo} · ` : ''}
                            {dg.tenHo}
                          </div>
                          <div className="font-mono text-xs text-[#78716C]">{dg.maHGD}</div>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <div className="text-xs font-medium text-[#1C1917]">
                            {dg.tenChuHo || '—'}
                          </div>
                          <div className="font-mono text-[11px] text-[#78716C]">
                            {dg.soDienThoaiChuHo || '—'}
                          </div>
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="text-xs font-semibold text-[#1C1917]">{dg.tenDotThu}</div>
                          <div className="text-[11px] text-[#8F6820]">
                            {dg.tenLKT ?? dg.maDT}
                          </div>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <div className="font-mono text-xs text-[#44403C]">
                            {formatDateTime(dg.ngayNop)}
                          </div>
                          <div className="text-[11px] text-[#78716C]">
                            {formatPaymentMethod(dg.hinhThucTT)}
                          </div>
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-bold text-[#8F6820] whitespace-nowrap">
                          {formatVnd(dg.soTien)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={pdfLoadingKey !== null}
                            onClick={() => void handleReceiptPdf(dg.maTT, 'open')}
                            className="rounded-lg border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#092E2F] disabled:opacity-50 cursor-pointer transition-colors"
                          >
                            {dg.maTT}
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* TAB 4: Phiếu thu gần đây & Xuất PDF (#15) */}
      {activeTab === 'receipts' && (
        <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <h3 className="text-base font-bold text-[#092E2F]">
                Lịch sử Phiếu thu &amp; Xuất PDF
              </h3>
              <p className="text-xs text-[#57534E] mt-0.5">
                Xem hoặc tải lại phiếu thu PDF (khổ A5) của bất kỳ giao dịch thu phí nào
              </p>
            </div>

            <div className="inline-flex items-center gap-1.5">
              <input
                type="text"
                value={manualReceiptCode}
                onChange={(e) => setManualReceiptCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && manualReceiptCode.trim()) {
                    e.preventDefault();
                    void handleReceiptPdf(manualReceiptCode, 'open');
                  }
                }}
                placeholder="Nhập mã phiếu (VD: TT20261010_01)"
                className="w-56 rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 font-mono text-xs text-[#1C1917] placeholder:text-[#8C8478] focus:border-[#0B3B3C] focus:outline-none"
              />
              <button
                type="button"
                disabled={!manualReceiptCode.trim() || pdfLoadingKey !== null}
                onClick={() => void handleReceiptPdf(manualReceiptCode, 'open')}
                className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-3.5 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                Mở PDF
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-[#E2DACB] text-sm">
              <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                <tr>
                  <th className="px-4 py-3.5">Mã phiếu thu</th>
                  <th className="px-3 py-3.5">Thời gian nộp</th>
                  <th className="px-3 py-3.5">Căn hộ &amp; Hộ gia đình</th>
                  <th className="px-3 py-3.5">Hình thức</th>
                  <th className="px-3 py-3.5">Người thu</th>
                  <th className="px-3 py-3.5 text-right">Số tiền thu</th>
                  <th className="px-4 py-3.5 text-right">Phiếu thu PDF</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {loadingDashboard ? (
                  <TableSkeletonRows rows={5} cols={7} />
                ) : (dashboard?.phieuThuGanDay.length ?? 0) === 0 ? (
                  <tr>
                    <td colSpan={7} className="px-6 py-8">
                      <EmptyState
                        title="Không có phiếu thu trong kỳ đã chọn"
                        description="Thử mở rộng khoảng ngày lọc hoặc chọn Toàn thời gian để xem lịch sử phiếu thu."
                      />
                    </td>
                  </tr>
                ) : (
                  dashboard!.phieuThuGanDay.map((pt) => {
                    const opening = pdfLoadingKey === `open:${pt.maTT}`;
                    const downloading = pdfLoadingKey === `download:${pt.maTT}`;
                    return (
                      <tr
                        key={pt.maTT}
                        className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                      >
                        <td className="px-4 py-3.5 whitespace-nowrap">
                          <div className="font-mono font-bold text-[#092E2F]">{pt.maTT}</div>
                          {pt.ghiChu && (
                            <div className="text-xs text-[#78716C] truncate max-w-[200px]">
                              {pt.ghiChu}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3.5 font-mono text-xs text-[#44403C] whitespace-nowrap">
                          {formatDateTime(pt.ngayNop)}
                        </td>
                        <td className="px-3 py-3.5">
                          <div className="font-semibold text-[#1C1917]">
                            {pt.soCanHo ? `Phòng ${pt.soCanHo} · ` : ''}
                            {pt.tenHo}
                          </div>
                          <div className="font-mono text-xs text-[#78716C]">{pt.maHGD}</div>
                        </td>
                        <td className="px-3 py-3.5 text-xs font-medium text-[#44403C] whitespace-nowrap">
                          {formatPaymentMethod(pt.hinhThucTT)}
                        </td>
                        <td className="px-3 py-3.5 text-xs text-[#44403C] whitespace-nowrap">
                          {pt.tenNguoiThu}
                        </td>
                        <td className="px-3 py-3.5 text-right font-mono font-bold text-[#0B5A48] whitespace-nowrap">
                          {formatVnd(pt.soTien)}
                        </td>
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={pdfLoadingKey !== null}
                              onClick={() => void handleReceiptPdf(pt.maTT, 'open')}
                              className="rounded-lg border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-2.5 py-1 text-xs font-semibold text-[#092E2F] disabled:opacity-50 cursor-pointer transition-colors"
                            >
                              {opening ? 'Đang mở...' : 'Xem / In'}
                            </button>
                            <button
                              type="button"
                              disabled={pdfLoadingKey !== null}
                              onClick={() => void handleReceiptPdf(pt.maTT, 'download')}
                              className="rounded-lg border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-2.5 py-1 text-xs font-medium text-[#44403C] disabled:opacity-50 cursor-pointer transition-colors"
                            >
                              {downloading ? '...' : 'Tải PDF'}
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
      )}

      {selectedMaHGD && (
        <HouseholdDebtCollectModal
          maHGD={selectedMaHGD}
          canCollect={canEdit}
          onClose={() => setSelectedMaHGD(null)}
          onCollected={() => {
            void loadDashboard();
            void loadDebtors();
            void loadDonations();
          }}
        />
      )}

      {contactTarget && (
        <DebtorContactModal target={contactTarget} onClose={() => setContactTarget(null)} />
      )}
    </div>
  );
}

const CHART_COLORS = [
  '#0B5A48',
  '#1E3A6D',
  '#C9A25B',
  '#D97706',
  '#0891B2',
  '#7C3AED',
  '#BE314F',
];

function formatCompactVnd(amount: number): string {
  if (amount >= 1_000_000_000) return `${(amount / 1_000_000_000).toFixed(1)} tỷ`;
  if (amount >= 1_000_000) return `${(amount / 1_000_000).toFixed(1)} tr`;
  if (amount >= 1_000) return `${Math.round(amount / 1_000)}k`;
  return `${Math.round(amount)}`;
}

function RevenueDonutChart({
  items,
  totalCollected,
  loading,
}: {
  items: FeeTypeStatResponse[];
  totalCollected: number;
  loading: boolean;
}) {
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [scope, setScope] = useState<'ALL' | 'DOANH_THU_BQT' | 'THU_HO'>('ALL');

  const { slices, scopedTotal } = useMemo(() => {
    const scopedItems =
      scope === 'ALL' ? items : items.filter((i) => i.nhomKhoanThu === scope);
    const nonZero = scopedItems
      .filter((i) => i.tongDaThu > 0)
      .sort((a, b) => b.tongDaThu - a.tongDaThu);
    const denom =
      scope === 'ALL'
        ? totalCollected > 0
          ? totalCollected
          : nonZero.reduce((sum, i) => sum + i.tongDaThu, 0)
        : nonZero.reduce((sum, i) => sum + i.tongDaThu, 0);
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;
    const built = nonZero.map((item, idx) => {
      const ratio = denom > 0 ? item.tongDaThu / denom : 0;
      const length = ratio * circumference;
      const slice = {
        ...item,
        color: CHART_COLORS[idx % CHART_COLORS.length],
        percent: Math.round(ratio * 1000) / 10,
        dashArray: `${length} ${circumference - length}`,
        dashOffset: -offset,
      };
      offset += length;
      return slice;
    });
    return { slices: built, scopedTotal: denom };
  }, [items, totalCollected, scope]);

  const activeSlice = slices.find((s) => s.maLKT === hoveredId) ?? null;
  const centerLabel =
    activeSlice?.tenLKT ??
    (scope === 'DOANH_THU_BQT'
      ? 'Doanh thu BQT'
      : scope === 'THU_HO'
        ? 'Tiền thu hộ'
        : 'Tổng thực thu');

  return (
    <section className="xl:col-span-5 rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] overflow-hidden flex flex-col">
      <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#092E2F]">Cơ cấu Thực thu theo Khoản</h3>
          <p className="text-[11px] text-[#57534E] mt-0.5">
            Di chuột lên lát biểu đồ hoặc chú thích để xem chi tiết
          </p>
        </div>
        <div className="inline-flex items-center gap-0.5 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-0.5">
          {(
            [
              { id: 'ALL', label: 'Tất cả' },
              { id: 'DOANH_THU_BQT', label: 'BQT' },
              { id: 'THU_HO', label: 'Thu hộ' },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => {
                setScope(opt.id);
                setHoveredId(null);
              }}
              className={`rounded-full px-2.5 py-0.5 text-[11px] cursor-pointer transition-colors ${
                scope === opt.id
                  ? 'bg-[#0B3B3C] text-white font-semibold'
                  : 'text-[#44403C] hover:text-[#092E2F] font-medium'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <div className="p-5 flex-1 flex items-center">
        {loading ? (
          <div className="flex items-center gap-5 w-full">
            <Skeleton className="h-36 w-36 rounded-full shrink-0" />
            <div className="flex-1 space-y-2.5">
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          </div>
        ) : slices.length === 0 ? (
          <div className="w-full">
            <EmptyState
              title="Chưa có dữ liệu thực thu"
              description="Biểu đồ cơ cấu sẽ hiển thị ngay khi có phiếu thu thuộc nhóm và kỳ đã chọn."
            />
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row items-center gap-5 w-full">
            <div className="relative h-40 w-40 shrink-0">
              <svg viewBox="0 0 150 150" className="h-full w-full -rotate-90">
                <circle
                  cx="75"
                  cy="75"
                  r="56"
                  fill="none"
                  stroke="#E8E1D5"
                  strokeWidth="18"
                />
                {slices.map((s) => {
                  const isActive = hoveredId === null || hoveredId === s.maLKT;
                  return (
                    <circle
                      key={s.maLKT}
                      cx="75"
                      cy="75"
                      r="56"
                      fill="none"
                      stroke={s.color}
                      strokeWidth={hoveredId === s.maLKT ? 22 : 18}
                      strokeDasharray={s.dashArray}
                      strokeDashoffset={s.dashOffset}
                      opacity={isActive ? 1 : 0.35}
                      className="transition-all duration-200 cursor-pointer"
                      onMouseEnter={() => setHoveredId(s.maLKT)}
                      onMouseLeave={() => setHoveredId(null)}
                    />
                  );
                })}
              </svg>
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center px-4">
                <span className="text-[10px] font-medium text-[#78716C] truncate max-w-[96px]">
                  {centerLabel}
                </span>
                <span className="font-mono text-sm font-bold text-[#092E2F] mt-0.5">
                  {formatCompactVnd(activeSlice ? activeSlice.tongDaThu : scopedTotal)}
                </span>
                {activeSlice && (
                  <span className="font-mono text-[10px] font-semibold text-[#0B5A48]">
                    {activeSlice.percent}%
                  </span>
                )}
              </div>
            </div>

            <div className="flex-1 w-full space-y-2 max-h-44 overflow-y-auto pr-1">
              {slices.map((s) => (
                <div
                  key={s.maLKT}
                  onMouseEnter={() => setHoveredId(s.maLKT)}
                  onMouseLeave={() => setHoveredId(null)}
                  className={`flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-xs transition-colors cursor-default ${
                    hoveredId === s.maLKT ? 'bg-[#F2EDE4]' : ''
                  }`}
                >
                  <div className="flex items-center gap-1.5 min-w-0">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: s.color }}
                    />
                    <span className="text-[#1C1917] font-medium truncate">{s.tenLKT}</span>
                    {s.nhomKhoanThu === 'THU_HO' && (
                      <span className="shrink-0 rounded border border-[#C5D3EB] bg-[#EBF0F8] px-1 py-0.2 text-[9px] font-semibold text-[#1E3A6D]">
                        Thu hộ
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0 font-mono">
                    <span className="font-semibold text-[#092E2F]">{formatCompactVnd(s.tongDaThu)}</span>
                    <span className="text-[11px] text-[#78716C] w-10 text-right">{s.percent}%</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function MonthlyComparisonChart({
  periods,
  loading,
}: {
  periods: PeriodStatResponse[];
  loading: boolean;
}) {
  const [hoveredMaDT, setHoveredMaDT] = useState<string | null>(null);

  const chartItems = useMemo(() => {
    return [...periods]
      .filter((p) => p.tongPhaiThu > 0 || p.tongDaThu > 0 || p.tongConNo > 0)
      .sort((a, b) => (a.nam ?? 0) - (b.nam ?? 0) || (a.thang ?? 0) - (b.thang ?? 0))
      .slice(-6);
  }, [periods]);

  const maxValue = useMemo(() => {
    const max = chartItems.reduce(
      (acc, p) => Math.max(acc, p.tongDaThu, p.tongConNo),
      0,
    );
    return max > 0 ? max : 1;
  }, [chartItems]);

  const activePeriod = chartItems.find((p) => p.maDT === hoveredMaDT) ?? null;

  return (
    <section className="xl:col-span-7 rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] overflow-hidden flex flex-col">
      <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-[#092E2F]">So sánh Đã thu &amp; Còn nợ theo Kỳ tháng</h3>
          <p className="text-[11px] text-[#57534E] mt-0.5">
            {activePeriod
              ? `Kỳ ${activePeriod.kyThu}: Đã thu ${formatVnd(activePeriod.tongDaThu)} · Còn nợ ${formatVnd(activePeriod.tongConNo)}`
              : 'Di chuột lên từng kỳ để xem chính xác số tiền phát sinh, đã thu và còn nợ'}
          </p>
        </div>

        <div className="inline-flex items-center gap-3 text-[11px] font-medium text-[#44403C]">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#0B5A48]" />
            Đã thu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-xs bg-[#BE314F]" />
            Còn nợ
          </span>
        </div>
      </div>

      <div className="p-5 flex-1 flex flex-col justify-end">
        {loading ? (
          <div className="grid grid-cols-4 gap-4 items-end h-44 pt-4">
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-36 w-full" />
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-32 w-full" />
          </div>
        ) : chartItems.length === 0 ? (
          <EmptyState
            title="Chưa có kỳ thu phát sinh"
            description="Biểu đồ cột sẽ hiển thị khi có ít nhất 1 kỳ thu phí tháng đã phát hành thông báo."
          />
        ) : (
          <div className="relative">
            {/* Subtle horizontal gridlines */}
            <div className="pointer-events-none absolute inset-x-0 top-2 bottom-9 flex flex-col justify-between">
              {[1, 0.5, 0].map((ratio) => (
                <div key={ratio} className="flex items-center gap-2">
                  <span className="w-12 text-right font-mono text-[10px] text-[#8C8478]">
                    {ratio === 0 ? '0' : formatCompactVnd(maxValue * ratio)}
                  </span>
                  <div className="flex-1 border-t border-dashed border-[#E2DACB]" />
                </div>
              ))}
            </div>

            <div className="pl-14 pt-2 flex items-end justify-around gap-3 h-48">
              {chartItems.map((p) => {
                const paidPct = Math.max(p.tongDaThu > 0 ? 4 : 0, (p.tongDaThu / maxValue) * 100);
                const debtPct = Math.max(p.tongConNo > 0 ? 4 : 0, (p.tongConNo / maxValue) * 100);
                const isHovered = hoveredMaDT === p.maDT;
                const rate =
                  p.tongPhaiThu > 0 ? Math.round((p.tongDaThu / p.tongPhaiThu) * 100) : 0;

                return (
                  <div
                    key={p.maDT}
                    onMouseEnter={() => setHoveredMaDT(p.maDT)}
                    onMouseLeave={() => setHoveredMaDT(null)}
                    className={`flex-1 max-w-[110px] h-full flex flex-col justify-end items-center rounded-xl px-2 py-1 transition-colors cursor-default ${
                      isHovered ? 'bg-[#F2EDE4]/80' : ''
                    }`}
                  >
                    <div className="w-full flex-1 flex items-end justify-center gap-2 pb-1">
                      <div className="flex flex-col items-center justify-end h-full w-6 sm:w-8">
                        {p.tongDaThu > 0 && (
                          <span className="font-mono text-[10px] font-semibold text-[#0B5A48] mb-1">
                            {formatCompactVnd(p.tongDaThu)}
                          </span>
                        )}
                        <div
                          className="w-full rounded-t-md bg-[#0B5A48] transition-all duration-300"
                          style={{ height: `${paidPct}%` }}
                        />
                      </div>

                      <div className="flex flex-col items-center justify-end h-full w-6 sm:w-8">
                        {p.tongConNo > 0 && (
                          <span className="font-mono text-[10px] font-semibold text-[#BE314F] mb-1">
                            {formatCompactVnd(p.tongConNo)}
                          </span>
                        )}
                        <div
                          className="w-full rounded-t-md bg-[#BE314F] transition-all duration-300"
                          style={{ height: `${debtPct}%` }}
                        />
                      </div>
                    </div>

                    <div className="pt-1.5 text-center border-t border-[#D8CFC0] w-full">
                      <div className="font-mono text-xs font-bold text-[#092E2F]">{p.kyThu}</div>
                      <div className="text-[10px] text-[#78716C]">{rate}% thu</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function ParkingStatisticsTab({
  stats,
  loading,
}: {
  stats: ParkingStatsResponse | null;
  loading: boolean;
}) {
  const [hoveredMaDT, setHoveredMaDT] = useState<string | null>(null);

  const months = stats?.theoThang ?? [];
  const chartItems = useMemo(
    () =>
      [...months]
        .sort((a, b) => (a.nam ?? 0) - (b.nam ?? 0) || (a.thang ?? 0) - (b.thang ?? 0))
        .slice(-6),
    [months],
  );
  const maxVal = useMemo(() => {
    const m = chartItems.reduce(
      (acc, r) => Math.max(acc, r.doanhThuXeMay, r.doanhThuOTo, r.tongConNo),
      0,
    );
    return m > 0 ? m : 1;
  }, [chartItems]);

  const activeMonth: MonthlyParkingRevenueResponse | null =
    chartItems.find((m) => m.maDT === hoveredMaDT) ?? null;

  return (
    <div className="space-y-6">
      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[#C8DAD4] bg-[#EDF2F0] p-4 text-[#092E2F]">
          <div className="text-xs font-bold text-[#44403C]">Tổng xe đang gửi</div>
          {loading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold">{stats?.tongXeDangGui ?? 0}</div>
          )}
          <div className="mt-1 text-[11px] text-[#57534E]">
            {stats?.soHoCoXeDangGui ?? 0} hộ có xe · {stats?.soXeNgungGui ?? 0} xe đã ngừng gửi
          </div>
        </div>

        <div className="rounded-2xl border border-[#C5D3EB] bg-[#EBF0F8] p-4 text-[#1E3A6D]">
          <div className="text-xs font-bold text-[#44403C]">Xe máy đang gửi</div>
          {loading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold">{stats?.soXeMayDangGui ?? 0}</div>
          )}
          <div className="mt-1 text-[11px] text-[#1E3A6D]/80">Phương tiện 2 bánh hiệu lực</div>
        </div>

        <div className="rounded-2xl border border-[#F2D69E] bg-[#FDF4E3] p-4 text-[#8F6820]">
          <div className="text-xs font-bold text-[#44403C]">Ô tô đang gửi</div>
          {loading ? (
            <Skeleton className="mt-2 h-8 w-16" />
          ) : (
            <div className="mt-1 font-mono text-2xl font-bold">{stats?.soOToDangGui ?? 0}</div>
          )}
          <div className="mt-1 text-[11px] text-[#8F6820]/85">Phương tiện 4 bánh hiệu lực</div>
        </div>

        <div className="rounded-2xl border border-[#B3DEC9] bg-[#E6F4EE] p-4 text-[#0B5A48]">
          <div className="text-xs font-bold text-[#44403C]">Doanh thu gửi xe thực thu</div>
          {loading ? (
            <Skeleton className="mt-2 h-8 w-28" />
          ) : (
            <div className="mt-1 font-mono text-xl sm:text-2xl font-bold truncate">
              {formatVnd(stats?.tongDoanhThuGuiXe ?? 0)}
            </div>
          )}
          <div className="mt-1 text-[11px] text-[#092E2F]">
            Phát sinh: {formatVnd(stats?.tongPhaiThuGuiXe ?? 0)} · Nợ:{' '}
            <strong className="text-[#BE314F]">{formatVnd(stats?.tongConNoGuiXe ?? 0)}</strong>
          </div>
        </div>
      </section>

      {/* Bar Chart: Monthly Parking Revenue */}
      <section className="rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] overflow-hidden">
        <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-bold text-[#092E2F]">Doanh thu Gửi xe theo Tháng</h3>
            <p className="text-[11px] text-[#57534E] mt-0.5">
              {activeMonth
                ? `Kỳ ${activeMonth.kyThu}: Xe máy ${formatVnd(activeMonth.doanhThuXeMay)} · Ô tô ${formatVnd(activeMonth.doanhThuOTo)} · Còn nợ ${formatVnd(activeMonth.tongConNo)}`
                : 'So sánh thực thu gửi xe máy, ô tô và số tiền còn nợ theo từng kỳ thu phí tháng'}
            </p>
          </div>
          <div className="inline-flex items-center gap-3 text-[11px] font-medium text-[#44403C]">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#1E3A6D]" />
              Xe máy
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#C9A25B]" />
              Ô tô
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-2.5 w-2.5 rounded-xs bg-[#BE314F]" />
              Còn nợ
            </span>
          </div>
        </div>

        <div className="p-5">
          {loading ? (
            <div className="grid grid-cols-4 gap-4 items-end h-44 pt-4">
              <Skeleton className="h-28 w-full" />
              <Skeleton className="h-36 w-full" />
              <Skeleton className="h-24 w-full" />
              <Skeleton className="h-32 w-full" />
            </div>
          ) : chartItems.length === 0 ? (
            <EmptyState
              title="Chưa có dữ liệu doanh thu gửi xe"
              description="Khi phát hành thông báo có phí gửi xe máy hoặc ô tô, biểu đồ theo tháng sẽ hiển thị tại đây."
            />
          ) : (
            <div className="flex items-end justify-around gap-3 h-48 pt-4">
              {chartItems.map((m) => {
                const motoPct = Math.max(
                  m.doanhThuXeMay > 0 ? 4 : 0,
                  (m.doanhThuXeMay / maxVal) * 100,
                );
                const carPct = Math.max(
                  m.doanhThuOTo > 0 ? 4 : 0,
                  (m.doanhThuOTo / maxVal) * 100,
                );
                const debtPct = Math.max(
                  m.tongConNo > 0 ? 4 : 0,
                  (m.tongConNo / maxVal) * 100,
                );
                return (
                  <div
                    key={m.maDT}
                    onMouseEnter={() => setHoveredMaDT(m.maDT)}
                    onMouseLeave={() => setHoveredMaDT(null)}
                    className={`flex-1 max-w-[130px] h-full flex flex-col justify-end items-center rounded-xl px-2 py-1 transition-colors ${
                      hoveredMaDT === m.maDT ? 'bg-[#F2EDE4]/80' : ''
                    }`}
                  >
                    <div className="w-full flex-1 flex items-end justify-center gap-1.5 pb-1">
                      <div className="flex flex-col items-center justify-end h-full w-5 sm:w-6">
                        {m.doanhThuXeMay > 0 && (
                          <span className="font-mono text-[9px] font-semibold text-[#1E3A6D] mb-0.5">
                            {formatCompactVnd(m.doanhThuXeMay)}
                          </span>
                        )}
                        <div
                          className="w-full rounded-t-md bg-[#1E3A6D]"
                          style={{ height: `${motoPct}%` }}
                        />
                      </div>
                      <div className="flex flex-col items-center justify-end h-full w-5 sm:w-6">
                        {m.doanhThuOTo > 0 && (
                          <span className="font-mono text-[9px] font-semibold text-[#8F6820] mb-0.5">
                            {formatCompactVnd(m.doanhThuOTo)}
                          </span>
                        )}
                        <div
                          className="w-full rounded-t-md bg-[#C9A25B]"
                          style={{ height: `${carPct}%` }}
                        />
                      </div>
                      <div className="flex flex-col items-center justify-end h-full w-5 sm:w-6">
                        {m.tongConNo > 0 && (
                          <span className="font-mono text-[9px] font-semibold text-[#BE314F] mb-0.5">
                            {formatCompactVnd(m.tongConNo)}
                          </span>
                        )}
                        <div
                          className="w-full rounded-t-md bg-[#BE314F]"
                          style={{ height: `${debtPct}%` }}
                        />
                      </div>
                    </div>
                    <div className="pt-1.5 text-center border-t border-[#D8CFC0] w-full">
                      <div className="font-mono text-xs font-bold text-[#092E2F]">{m.kyThu}</div>
                      <div className="text-[10px] text-[#78716C]">
                        {m.soXeMayTinhPhi} XM · {m.soOToTinhPhi} ÔT
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Detailed Monthly Table */}
      <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
        <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4">
          <h3 className="text-base font-bold text-[#092E2F]">
            Chi tiết Doanh thu Gửi xe theo từng Kỳ tháng
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full divide-y divide-[#E2DACB] text-sm">
            <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
              <tr>
                <th className="px-4 py-3.5">Kỳ tháng</th>
                <th className="px-3 py-3.5 text-center">Lượt xe tính phí</th>
                <th className="px-3 py-3.5 text-right">Thu xe máy</th>
                <th className="px-3 py-3.5 text-right">Thu ô tô</th>
                <th className="px-3 py-3.5 text-right">Tổng phát sinh</th>
                <th className="px-3 py-3.5 text-right">Tổng thực thu</th>
                <th className="px-4 py-3.5 text-right">Còn nợ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {loading ? (
                <TableSkeletonRows rows={4} cols={7} />
              ) : months.length === 0 ? (
                <tr>
                  <td colSpan={7} className="px-6 py-8">
                    <EmptyState
                      title="Chưa có kỳ phát sinh phí gửi xe"
                      description="Các kỳ thu phí tháng có dòng phí gửi xe sẽ hiển thị chi tiết tại đây."
                    />
                  </td>
                </tr>
              ) : (
                months.map((m) => (
                  <tr
                    key={m.maDT}
                    className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono font-bold text-[#092E2F]">{m.kyThu}</div>
                      <div className="font-mono text-[11px] text-[#78716C]">{m.maDT}</div>
                    </td>
                    <td className="px-3 py-3.5 text-center text-xs whitespace-nowrap">
                      <span className="inline-flex rounded-full border border-[#C5D3EB] bg-[#EBF0F8] px-2 py-0.5 font-mono font-semibold text-[#1E3A6D] mr-1">
                        {m.soXeMayTinhPhi} xe máy
                      </span>
                      <span className="inline-flex rounded-full border border-[#F2D69E] bg-[#FDF4E3] px-2 py-0.5 font-mono font-semibold text-[#8F6820]">
                        {m.soOToTinhPhi} ô tô
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-xs text-[#1E3A6D] whitespace-nowrap">
                      <div className="font-semibold">{formatVnd(m.doanhThuXeMay)}</div>
                      <div className="text-[10px] text-[#78716C]">
                        / {formatVnd(m.phaiThuXeMay)}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-xs text-[#8F6820] whitespace-nowrap">
                      <div className="font-semibold">{formatVnd(m.doanhThuOTo)}</div>
                      <div className="text-[10px] text-[#78716C]">
                        / {formatVnd(m.phaiThuOTo)}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-xs whitespace-nowrap">
                      {formatVnd(m.tongPhaiThu)}
                    </td>
                    <td className="px-3 py-3.5 text-right font-mono text-xs font-bold text-[#0B5A48] whitespace-nowrap">
                      {formatVnd(m.tongDoanhThu)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-mono text-xs whitespace-nowrap">
                      <span
                        className={
                          m.tongConNo > 0 ? 'font-bold text-[#BE314F]' : 'text-[#0B5A48] font-medium'
                        }
                      >
                        {formatVnd(m.tongConNo)}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            {!loading && months.length > 0 && (
              <tfoot className="bg-[#F2EDE4] border-t-2 border-[#D8CFC0] font-semibold text-xs text-[#092E2F]">
                <tr>
                  <td className="px-4 py-3 uppercase tracking-wider">
                    Tổng cộng ({months.length} kỳ)
                  </td>
                  <td className="px-3 py-3 text-center font-mono whitespace-nowrap">
                    {months.reduce((sum, m) => sum + (m.soXeMayTinhPhi ?? 0), 0)} XM ·{' '}
                    {months.reduce((sum, m) => sum + (m.soOToTinhPhi ?? 0), 0)} ÔT
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-[#1E3A6D] whitespace-nowrap">
                    {formatVnd(months.reduce((sum, m) => sum + (m.doanhThuXeMay ?? 0), 0))}
                  </td>
                  <td className="px-3 py-3 text-right font-mono text-[#8F6820] whitespace-nowrap">
                    {formatVnd(months.reduce((sum, m) => sum + (m.doanhThuOTo ?? 0), 0))}
                  </td>
                  <td className="px-3 py-3 text-right font-mono whitespace-nowrap">
                    {formatVnd(months.reduce((sum, m) => sum + (m.tongPhaiThu ?? 0), 0))}
                  </td>
                  <td className="px-3 py-3 text-right font-mono font-bold text-[#0B5A48] whitespace-nowrap">
                    {formatVnd(months.reduce((sum, m) => sum + (m.tongDoanhThu ?? 0), 0))}
                  </td>
                  <td className="px-4 py-3 text-right font-mono font-bold text-[#BE314F] whitespace-nowrap">
                    {formatVnd(months.reduce((sum, m) => sum + (m.tongConNo ?? 0), 0))}
                  </td>
                </tr>
              </tfoot>
            )}
          </table>
        </div>
      </section>
    </div>
  );
}
