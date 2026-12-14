import { useCallback, useEffect, useMemo, useState } from 'react';
import { feeService } from '../services';
import type {
  DotThuResponse,
  LoaiKhoanThuResponse,
  NoticeSummaryResponse,
  PageResponse,
  TrangThaiThongBao,
} from '../types/fee';
import {
  CACH_TINH_LABELS,
  CHU_KY_THU_LABELS,
  LOAI_THU_BADGES,
  LOAI_THU_LABELS,
  TRANG_THAI_DOT_THU_BADGES,
  TRANG_THAI_DOT_THU_LABELS,
  TRANG_THAI_KHOAN_THU_BADGES,
  TRANG_THAI_KHOAN_THU_LABELS,
  TRANG_THAI_THONG_BAO_BADGES,
  TRANG_THAI_THONG_BAO_LABELS,
} from '../constants/labels';
import { getErrorMessage } from '../utils/error';
import { formatDate, formatVnd } from '../utils/format';
import {
  CreateCampaignModal,
  CreateFeeTypeModal,
  CreatePeriodModal,
  NoticeDetailModal,
  PeriodGenerateModal,
  UpdateFeePriceModal,
} from './modals/FeeModals';
import { CreateUtilityFeeTypeModal } from './modals/UtilityModals';
import { UtilityBillingPanel } from './UtilityBillingPanel';
import { ConfirmModal } from './ui/ConfirmModal';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface FeesSectionProps {
  canEdit: boolean;
}

type ActiveTab = 'notices' | 'periods' | 'utilities' | 'types' | 'campaigns';
type NoticeStatusFilter = '' | TrangThaiThongBao;

export function FeesSection({ canEdit }: FeesSectionProps) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>('notices');

  const [feeTypes, setFeeTypes] = useState<LoaiKhoanThuResponse[]>([]);
  const [campaigns, setCampaigns] = useState<DotThuResponse[]>([]);
  const [createdPeriods, setCreatedPeriods] = useState<DotThuResponse[]>([]);
  const [noticePage, setNoticePage] = useState<PageResponse<NoticeSummaryResponse> | null>(null);
  const [discoveredPeriods, setDiscoveredPeriods] = useState<Array<{ maDT: string; kyThu: string }>>([]);

  const [loadingBase, setLoadingBase] = useState(true);
  const [loadingNotices, setLoadingNotices] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [noticeKeyword, setNoticeKeyword] = useState('');
  const [noticeMaDT, setNoticeMaDT] = useState('');
  const [utilityMaDT, setUtilityMaDT] = useState('');
  const [noticeStatus, setNoticeStatus] = useState<NoticeStatusFilter>('');
  const [pageIndex, setPageIndex] = useState(0);

  const [editingPrice, setEditingPrice] = useState<LoaiKhoanThuResponse | null>(null);
  const [createTypeOpen, setCreateTypeOpen] = useState(false);
  const [createUtilityTypeOpen, setCreateUtilityTypeOpen] = useState(false);
  const [createCampaignOpen, setCreateCampaignOpen] = useState(false);
  const [createPeriodOpen, setCreatePeriodOpen] = useState(false);
  const [generateModal, setGenerateModal] = useState<{ open: boolean; maDT?: string }>({
    open: false,
  });
  const [detailMaTB, setDetailMaTB] = useState<string | null>(null);
  const [deletePeriodTarget, setDeletePeriodTarget] = useState<{ maDT: string; label: string } | null>(
    null,
  );
  const [deletingPeriod, setDeletingPeriod] = useState(false);
  const [lockPeriodTarget, setLockPeriodTarget] = useState<{
    period: DotThuResponse;
    nextLocked: boolean;
  } | null>(null);
  const [lockingPeriod, setLockingPeriod] = useState(false);

  const loadBaseData = useCallback(async () => {
    setLoadingBase(true);
    setError(null);
    try {
      const [typesList, campaignsList, periodsList] = await Promise.all([
        feeService.listTypes(),
        feeService.listCampaigns(),
        feeService.listPeriods().catch(() => [] as DotThuResponse[]),
      ]);
      setFeeTypes(typesList);
      setCampaigns(campaignsList);
      setCreatedPeriods(periodsList);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoadingBase(false);
    }
  }, [toast]);

  const loadNotices = useCallback(async () => {
    setLoadingNotices(true);
    setError(null);
    try {
      const res = await feeService.searchNotices({
        maDT: noticeMaDT || undefined,
        trangThai: noticeStatus || undefined,
        keyword: noticeKeyword || undefined,
        page: pageIndex,
        size: 15,
      });
      setNoticePage(res);

      setDiscoveredPeriods((prev) => {
        const map = new Map<string, string>();
        for (const p of prev) map.set(p.maDT, p.kyThu);
        for (const item of res.content) {
          if (!map.has(item.maDT)) {
            map.set(item.maDT, item.kyThu);
          }
        }
        return Array.from(map.entries()).map(([maDT, kyThu]) => ({ maDT, kyThu }));
      });
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoadingNotices(false);
    }
  }, [noticeMaDT, noticeStatus, noticeKeyword, pageIndex, toast]);

  useEffect(() => {
    void loadBaseData();
  }, [loadBaseData]);

  useEffect(() => {
    void loadNotices();
  }, [loadNotices]);

  const feeTypeNameById = useMemo(() => {
    const map = new Map<string, string>();
    for (const t of feeTypes) map.set(t.maLKT, t.tenLKT);
    return map;
  }, [feeTypes]);

  const knownPeriods = useMemo(() => {
    const map = new Map<string, string>();
    for (const p of createdPeriods) {
      map.set(p.maDT, `${p.kyThu} (${p.maDT})`);
    }
    for (const p of discoveredPeriods) {
      if (!map.has(p.maDT)) {
        map.set(p.maDT, `${p.kyThu} (${p.maDT})`);
      }
    }
    return Array.from(map.entries())
      .map(([maDT, label]) => ({ maDT, label }))
      .sort((a, b) => b.maDT.localeCompare(a.maDT));
  }, [createdPeriods, discoveredPeriods]);

  const generatablePeriods = useMemo(() => {
    const lockedIds = new Set(
      createdPeriods.filter((p) => p.trangThai === 'DA_KHOA').map((p) => p.maDT),
    );
    return knownPeriods.filter((p) => !lockedIds.has(p.maDT));
  }, [createdPeriods, knownPeriods]);

  const selectedNoticePeriod = useMemo(
    () => createdPeriods.find((p) => p.maDT === noticeMaDT) ?? null,
    [createdPeriods, noticeMaDT],
  );

  async function handleConfirmDeletePeriod() {
    if (!deletePeriodTarget || deletingPeriod) return;
    setDeletingPeriod(true);
    try {
      const targetMaDT = deletePeriodTarget.maDT;
      await feeService.deletePeriod(targetMaDT);
      toast.success(`Đã xóa kỳ thu ${deletePeriodTarget.label}`);
      setDeletePeriodTarget(null);
      setDiscoveredPeriods((prev) => prev.filter((p) => p.maDT !== targetMaDT));
      if (noticeMaDT === targetMaDT) {
        setNoticeMaDT('');
        setPageIndex(0);
      }
      await Promise.all([loadBaseData(), loadNotices()]);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeletingPeriod(false);
    }
  }

  async function handleConfirmLockPeriod() {
    if (!lockPeriodTarget || lockingPeriod) return;
    setLockingPeriod(true);
    try {
      const { period, nextLocked } = lockPeriodTarget;
      const updated = await feeService.setPeriodLocked(period.maDT, nextLocked);
      setCreatedPeriods((prev) => prev.map((p) => (p.maDT === updated.maDT ? updated : p)));
      toast.success(
        nextLocked
          ? `Đã khóa kỳ thu ${period.kyThu} (${period.maDT})`
          : `Đã mở khóa kỳ thu ${period.kyThu} (${period.maDT})`,
      );
      setLockPeriodTarget(null);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLockingPeriod(false);
    }
  }

  const activeTypesCount = feeTypes.filter((t) => t.trangThai === 'HOAT_DONG').length;
  const openCampaignsCount = campaigns.filter((c) => c.trangThai !== 'DA_KHOA').length;
  const notices = noticePage?.content ?? [];
  const totalNotices = noticePage?.totalElements ?? 0;

  return (
    <div className="space-y-5">
      {/* Compact Page Header */}
      <header className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] border-l-4 border-l-[#092E2F] px-5 py-4 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 shadow-xs">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="h-10 w-10 rounded-xl bg-[#092E2F] text-[#F4DDA9] flex items-center justify-center shrink-0">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#092E2F]">
                Khoản thu &amp; Thông báo phí
              </h2>
              {!canEdit && (
                <span className="inline-flex items-center rounded-full border border-[#D8CFC0] bg-[#F2EDE4] px-2.5 py-0.5 text-[11px] font-medium text-[#57534E]">
                  Chỉ xem
                </span>
              )}
            </div>
            <p className="text-xs text-[#57534E] truncate">
              Cấu hình đơn giá dịch vụ, mở kỳ thu tháng, phát hành thông báo và quản lý quỹ đóng góp
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canEdit && (
            <>
              <button
                type="button"
                onClick={() => setCreateTypeOpen(true)}
                className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3 py-2 text-xs font-medium text-[#44403C] cursor-pointer transition-colors"
              >
                + Quỹ tự nguyện
              </button>
              <button
                type="button"
                onClick={() => setCreateCampaignOpen(true)}
                className="rounded-xl border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-3 py-2 text-xs font-semibold text-[#092E2F] cursor-pointer transition-colors"
              >
                + Đợt đóng góp
              </button>
              <button
                type="button"
                onClick={() => setCreatePeriodOpen(true)}
                className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
              >
                + Lập kỳ thu tháng
              </button>
            </>
          )}
          <button
            type="button"
            disabled={loadingBase || loadingNotices}
            onClick={() => {
              void loadBaseData();
              void loadNotices();
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3 py-2 text-xs font-medium text-[#44403C] disabled:opacity-60 cursor-pointer transition-colors"
          >
            <svg
              className={`h-3.5 w-3.5 ${loadingBase || loadingNotices ? 'animate-spin' : ''}`}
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

      {/* Clean KPI Strip (metrics only + 1 primary generate action) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#57534E]">Thông báo thu</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#092E2F]" />
          </div>
          {loadingNotices ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <div className="mt-1.5 font-mono text-2xl font-bold text-[#092E2F]">{totalNotices}</div>
          )}
        </div>

        <div className="rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#57534E]">Khoản đang áp dụng</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#0B5A48]" />
          </div>
          {loadingBase ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-[#0B5A48]">
                {activeTypesCount}
              </span>
              <span className="text-xs text-[#78716C]">/ {feeTypes.length} loại</span>
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#57534E]">Đợt quỹ đóng góp</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#C9A25B]" />
          </div>
          {loadingBase ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <div className="mt-1.5 flex items-baseline gap-2">
              <span className="font-mono text-2xl font-bold text-[#8F6820]">
                {campaigns.length}
              </span>
              <span className="text-xs text-[#78716C]">({openCampaignsCount} đang nhận)</span>
            </div>
          )}
        </div>

        <button
          type="button"
          disabled={!canEdit}
          onClick={() => setGenerateModal({ open: true })}
          className={`text-left rounded-2xl border p-4 flex items-center justify-between gap-3 transition-all duration-200 ${
            canEdit
              ? 'bg-[#FDF4E3] border-[#C9A25B] text-[#092E2F] cursor-pointer hover:bg-[#F7E5BC] hover:shadow-sm'
              : 'bg-[#F2EDE4] border-[#D8CFC0] text-[#78716C] cursor-default'
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-semibold text-[#8F6820]">Phát hành thông báo</div>
            <div className="mt-1 text-sm sm:text-base font-bold truncate">
              {canEdit ? 'Xem trước & Chốt sổ →' : 'Chỉ Kế toán'}
            </div>
          </div>
          <div className="h-9 w-9 rounded-xl bg-[#092E2F] text-[#F4DDA9] flex items-center justify-center shrink-0">
            <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 10.5v6m3-3H9m4.06-7.19l-2.12-2.12a1.5 1.5 0 00-1.061-.44H4.5A2.25 2.25 0 002.25 6v12a2.25 2.25 0 002.25 2.25h15A2.25 2.25 0 0021.75 18V9a2.25 2.25 0 00-2.25-2.25h-5.379a1.5 1.5 0 01-1.06-.44z" />
            </svg>
          </div>
        </button>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FBECEF] border border-[#F1C4CC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm font-medium text-[#BE314F]">{error}</p>
          <button
            type="button"
            onClick={() => {
              void loadBaseData();
              void loadNotices();
            }}
            className="rounded-full bg-[#BE314F] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Sub-navigation Tabs */}
      <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#F2EDE4] border border-[#D8CFC0] p-1">
        {(
          [
            { id: 'notices', label: `Thông báo thu (${totalNotices})` },
            { id: 'periods', label: `Kỳ thu tháng (${createdPeriods.length})` },
            { id: 'utilities', label: 'Thu hộ (Điện · Nước · Internet)' },
            { id: 'types', label: `Loại khoản thu (${feeTypes.length})` },
            { id: 'campaigns', label: `Đợt đóng góp (${campaigns.length})` },
          ] as const
        ).map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id)}
            className={`rounded-full px-4 py-1.5 text-sm cursor-pointer transition-colors ${
              activeTab === tab.id
                ? 'bg-[#0B3B3C] text-white font-semibold'
                : 'text-[#44403C] hover:text-[#092E2F] font-medium'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 1: Notices */}
      {activeTab === 'notices' && (
        <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <input
                type="text"
                value={noticeKeyword}
                onChange={(e) => {
                  setNoticeKeyword(e.target.value);
                  setPageIndex(0);
                }}
                placeholder="Tìm mã căn, số phòng, tên hộ..."
                className="w-full sm:w-64 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
              />

              <select
                value={noticeMaDT}
                onChange={(e) => {
                  setNoticeMaDT(e.target.value);
                  setPageIndex(0);
                }}
                aria-label="Lọc theo kỳ thu"
                className="rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3 py-2 text-sm text-[#44403C] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
              >
                <option value="">Tất cả kỳ thu</option>
                {knownPeriods.map((p) => (
                  <option key={p.maDT} value={p.maDT}>
                    Kỳ {p.label}
                  </option>
                ))}
              </select>

              {canEdit && noticeMaDT && selectedNoticePeriod && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setLockPeriodTarget({
                        period: selectedNoticePeriod,
                        nextLocked: selectedNoticePeriod.trangThai !== 'DA_KHOA',
                      })
                    }
                    className={`rounded-xl border px-3 py-2 text-xs font-semibold cursor-pointer transition-colors ${
                      selectedNoticePeriod.trangThai === 'DA_KHOA'
                        ? 'border-[#B3DEC9] bg-[#E6F4EE] text-[#0B5A48] hover:bg-[#0B5A48] hover:text-white'
                        : 'border-[#F2D69E] bg-[#FDF4E3] text-[#8F6820] hover:bg-[#C9A25B] hover:text-[#092E2F]'
                    }`}
                  >
                    {selectedNoticePeriod.trangThai === 'DA_KHOA' ? 'Mở khóa kỳ' : 'Khóa kỳ này'}
                  </button>

                  {(() => {
                    const isLocked = selectedNoticePeriod.trangThai === 'DA_KHOA';
                    const hasPayments = Boolean(selectedNoticePeriod.coThanhToan);
                    const canDelete = !isLocked && !hasPayments;
                    const reason = isLocked
                      ? 'Kỳ thu đang bị khóa — cần mở khóa trước khi xóa'
                      : hasPayments
                        ? 'Kỳ thu đã phát sinh giao dịch thanh toán, không thể xóa'
                        : undefined;
                    return (
                      <button
                        type="button"
                        disabled={!canDelete}
                        title={reason}
                        onClick={() =>
                          setDeletePeriodTarget({
                            maDT: selectedNoticePeriod.maDT,
                            label: `${selectedNoticePeriod.kyThu} (${selectedNoticePeriod.maDT})`,
                          })
                        }
                        className={`rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
                          canDelete
                            ? 'border-[#F1C4CC] bg-[#FBECEF] hover:bg-[#BE314F] text-[#BE314F] hover:text-white cursor-pointer'
                            : 'border-[#E2DACB] bg-[#F2EDE4] text-[#A8A29E] cursor-not-allowed'
                        }`}
                      >
                        Xóa kỳ này
                      </button>
                    );
                  })()}
                </>
              )}
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1 self-start xl:self-auto">
              {(
                [
                  { id: '', label: 'Tất cả' },
                  { id: 'CHUA_THANH_TOAN', label: 'Chưa nộp' },
                  { id: 'CON_THIEU', label: 'Còn thiếu' },
                  { id: 'DA_THANH_TOAN', label: 'Đã nộp đủ' },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id || 'ALL'}
                  type="button"
                  onClick={() => {
                    setNoticeStatus(pill.id);
                    setPageIndex(0);
                  }}
                  className={`rounded-full px-3 py-1 text-xs cursor-pointer transition-colors ${
                    noticeStatus === pill.id
                      ? 'bg-[#0B3B3C] text-white font-semibold'
                      : 'text-[#44403C] hover:text-[#092E2F] font-medium'
                  }`}
                >
                  {pill.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-[#E2DACB] text-sm">
              <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                <tr>
                  <th className="px-4 py-3.5">Thông báo / Kỳ</th>
                  <th className="px-3 py-3.5">Căn hộ &amp; Hộ gia đình</th>
                  <th className="px-3 py-3.5">Hạn nộp</th>
                  <th className="px-3 py-3.5 text-right">Phát sinh kỳ</th>
                  <th className="px-3 py-3.5 text-right" title="Ảnh chụp nợ cũ tại thời điểm lập thông báo">
                    Nợ cũ (lúc lập)
                  </th>
                  <th className="px-3 py-3.5 text-right" title="Tổng phát sinh + nợ cũ chụp tại ngày lập">
                    Tổng lúc lập
                  </th>
                  <th className="px-3 py-3.5">Trạng thái kỳ</th>
                  <th className="px-4 py-3.5 text-right">Chi tiết</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {loadingNotices ? (
                  <TableSkeletonRows rows={6} cols={8} />
                ) : notices.length === 0 ? (
                  <tr className="bg-[#FCFBF8]">
                    <td colSpan={8} className="px-6 py-8">
                      <EmptyState
                        title="Không có thông báo thu phù hợp"
                        description="Thử thay đổi bộ lọc kỳ thu hoặc phát hành thông báo cho kỳ tháng mới."
                      />
                    </td>
                  </tr>
                ) : (
                  notices.map((n) => (
                    <tr
                      key={n.maTB}
                      className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="font-mono text-xs font-semibold text-[#0B3B3C]">{n.maTB}</div>
                        <div className="font-mono text-[11px] text-[#78716C]">Kỳ {n.kyThu}</div>
                      </td>
                      <td className="px-3 py-3.5">
                        <div className="font-semibold text-[#1C1917]">
                          Phòng {n.soCanHo} · {n.tenHo}
                        </div>
                        <div className="font-mono text-xs text-[#78716C]">
                          {n.maHGD} · {n.maCanHo}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs text-[#44403C] whitespace-nowrap">
                        {formatDate(n.hanNop)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs text-[#1C1917] whitespace-nowrap">
                        {formatVnd(n.tienPhatSinhKyNay)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs text-[#8F6820] whitespace-nowrap">
                        {formatVnd(n.noCuTonDong)}
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs font-bold text-[#092E2F] whitespace-nowrap">
                        {formatVnd(n.tongSoTien)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            TRANG_THAI_THONG_BAO_BADGES[n.trangThai]
                          }`}
                        >
                          {TRANG_THAI_THONG_BAO_LABELS[n.trangThai]}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setDetailMaTB(n.maTB)}
                          className="rounded-lg border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B3B3C] hover:bg-[#F2EDE4] cursor-pointer transition-colors"
                        >
                          Xem dòng phí
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          {noticePage && noticePage.totalPages > 1 && (
            <div className="bg-[#F2EDE4] border-t border-[#D8CFC0] px-4 sm:px-5 py-3 flex items-center justify-between gap-3 text-xs text-[#44403C]">
              <span className="font-mono">
                Trang {noticePage.page + 1} / {noticePage.totalPages} ({noticePage.totalElements} thông báo)
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={noticePage.page <= 0 || loadingNotices}
                  onClick={() => setPageIndex((p) => Math.max(0, p - 1))}
                  className="rounded-lg border border-[#D8CFC0] bg-white px-3 py-1.5 font-medium text-[#0B3B3C] hover:bg-[#FCFBF8] disabled:opacity-50 cursor-pointer"
                >
                  ← Trước
                </button>
                <button
                  type="button"
                  disabled={noticePage.page + 1 >= noticePage.totalPages || loadingNotices}
                  onClick={() => setPageIndex((p) => p + 1)}
                  className="rounded-lg border border-[#D8CFC0] bg-white px-3 py-1.5 font-medium text-[#0B3B3C] hover:bg-[#FCFBF8] disabled:opacity-50 cursor-pointer"
                >
                  Sau →
                </button>
              </div>
            </div>
          )}
        </section>
      )}

      {/* Tab 1b: Monthly Billing Periods */}
      {activeTab === 'periods' && (
        <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#092E2F]">Danh sách Kỳ thu phí hàng tháng</h3>
              <p className="text-xs text-[#57534E]">
                Quản lý khóa/mở khóa kỳ thu, phát hành thông báo hoặc xóa các kỳ chưa khóa và chưa phát sinh thanh toán.
              </p>
            </div>
            {canEdit && (
              <button
                type="button"
                onClick={() => setCreatePeriodOpen(true)}
                className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-3.5 py-2 text-xs font-semibold text-white cursor-pointer transition-colors"
              >
                + Lập kỳ thu tháng
              </button>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-[#E2DACB] text-sm">
              <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                <tr>
                  <th className="px-4 py-3.5">Mã / Tên kỳ thu</th>
                  <th className="px-3 py-3.5">Kỳ tháng</th>
                  <th className="px-3 py-3.5">Thời gian thu</th>
                  <th className="px-3 py-3.5">Trạng thái</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {loadingBase ? (
                  <TableSkeletonRows rows={4} cols={5} />
                ) : createdPeriods.length === 0 ? (
                  <tr className="bg-[#FCFBF8]">
                    <td colSpan={5} className="px-6 py-8">
                      <EmptyState
                        title="Chưa có kỳ thu phí hàng tháng"
                        description="Nhấn + Lập kỳ thu tháng để tạo đợt thu phí mới cho tòa nhà."
                      />
                    </td>
                  </tr>
                ) : (
                  createdPeriods.map((p) => {
                    const isLocked = p.trangThai === 'DA_KHOA';
                    const hasPayments = Boolean(p.coThanhToan);
                    const canDelete = !isLocked && !hasPayments;
                    const deleteDisabledReason = isLocked
                      ? 'Kỳ thu đang bị khóa — cần mở khóa trước khi xóa'
                      : hasPayments
                        ? 'Kỳ thu đã phát sinh giao dịch thanh toán, không thể xóa'
                        : undefined;
                    return (
                      <tr
                        key={p.maDT}
                        className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                      >
                        <td className="px-4 py-3.5">
                          <div className="font-semibold text-[#1C1917]">{p.tenDotThu}</div>
                          <div className="font-mono text-xs text-[#78716C]">{p.maDT}</div>
                        </td>
                        <td className="px-3 py-3.5 font-mono text-xs font-semibold text-[#0B3B3C] whitespace-nowrap">
                          {p.kyThu}
                        </td>
                        <td className="px-3 py-3.5 font-mono text-xs text-[#44403C] whitespace-nowrap">
                          {formatDate(p.ngayBatDau)} → {formatDate(p.hanNop)}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <div className="flex flex-col items-start gap-1">
                            <span
                              className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                                TRANG_THAI_DOT_THU_BADGES[p.trangThai]
                              }`}
                            >
                              {TRANG_THAI_DOT_THU_LABELS[p.trangThai]}
                            </span>
                            {hasPayments && (
                              <span className="inline-flex rounded-full border border-[#C5D3EB] bg-[#EBF0F8] px-2 py-0.5 text-[10px] font-medium text-[#1E3A6D]">
                                Đã có thu tiền
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="inline-flex flex-wrap items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                setNoticeMaDT(p.maDT);
                                setPageIndex(0);
                                setActiveTab('notices');
                              }}
                              className="rounded-lg border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B3B3C] hover:bg-[#F2EDE4] cursor-pointer transition-colors whitespace-nowrap"
                            >
                              Xem TB
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setUtilityMaDT(p.maDT);
                                setActiveTab('utilities');
                              }}
                              className="rounded-lg border border-[#C5D3EB] bg-[#EBF0F8] px-2.5 py-1.5 text-xs font-medium text-[#1E3A6D] hover:bg-[#1E3A6D] hover:text-white cursor-pointer transition-colors whitespace-nowrap"
                            >
                              Thu hộ
                            </button>
                            {canEdit && (
                              <>
                                {!isLocked && (
                                  <button
                                    type="button"
                                    onClick={() => setGenerateModal({ open: true, maDT: p.maDT })}
                                    className="rounded-lg border border-[#C8DAD4] bg-[#EDF2F0] px-2.5 py-1.5 text-xs font-medium text-[#0B3B3C] hover:bg-[#0B3B3C] hover:text-white cursor-pointer transition-colors whitespace-nowrap"
                                  >
                                    Phát hành
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() =>
                                    setLockPeriodTarget({ period: p, nextLocked: !isLocked })
                                  }
                                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                                    isLocked
                                      ? 'border-[#B3DEC9] bg-[#E6F4EE] text-[#0B5A48] hover:bg-[#0B5A48] hover:text-white'
                                      : 'border-[#F2D69E] bg-[#FDF4E3] text-[#8F6820] hover:bg-[#C9A25B] hover:text-[#092E2F]'
                                  }`}
                                >
                                  {isLocked ? 'Mở khóa' : 'Khóa kỳ'}
                                </button>
                                <button
                                  type="button"
                                  disabled={!canDelete}
                                  title={deleteDisabledReason}
                                  onClick={() =>
                                    setDeletePeriodTarget({
                                      maDT: p.maDT,
                                      label: `${p.kyThu} (${p.maDT})`,
                                    })
                                  }
                                  className={`rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                                    canDelete
                                      ? 'border-[#F1C4CC] bg-[#FBECEF] text-[#BE314F] hover:bg-[#BE314F] hover:text-white cursor-pointer'
                                      : 'border-[#E2DACB] bg-[#F2EDE4] text-[#A8A29E] cursor-not-allowed'
                                  }`}
                                >
                                  Xóa kỳ
                                </button>
                              </>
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
      )}

      {/* Tab 2: Utility Billing (Điện, Nước, Internet) */}
      {activeTab === 'utilities' && (
        <UtilityBillingPanel
          canEdit={canEdit}
          periods={createdPeriods}
          initialMaDT={utilityMaDT || noticeMaDT || undefined}
          onNoticesUpdated={() => {
            void loadBaseData();
            void loadNotices();
          }}
        />
      )}

      {/* Tab 3: Fee Types */}
      {activeTab === 'types' && (
        <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#092E2F]">Danh mục Loại khoản thu</h3>
              <p className="text-xs text-[#57534E]">
                Khoản bắt buộc có đơn giá cố định (dịch vụ, quản lý, gửi xe) sửa được giá; khoản thu hộ (điện, nước, internet) thu theo thông báo hàng tháng.
              </p>
            </div>
            {canEdit && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCreateUtilityTypeOpen(true)}
                  className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-3 py-1.5 text-xs font-semibold text-white cursor-pointer transition-colors"
                >
                  + Tạo loại thu hộ
                </button>
              </div>
            )}
          </div>

          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-[#E2DACB] text-sm">
              <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                <tr>
                  <th className="px-4 py-3.5">Mã / Tên khoản thu</th>
                  <th className="px-3 py-3.5">Phân loại</th>
                  <th className="px-3 py-3.5">Cách tính &amp; Chu kỳ</th>
                  <th className="px-3 py-3.5 text-right">Đơn giá</th>
                  <th className="px-3 py-3.5">Trạng thái</th>
                  {canEdit && <th className="px-4 py-3.5 text-right">Thao tác</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {loadingBase ? (
                  <TableSkeletonRows rows={5} cols={canEdit ? 6 : 5} />
                ) : feeTypes.length === 0 ? (
                  <tr className="bg-[#FCFBF8]">
                    <td colSpan={canEdit ? 6 : 5} className="px-6 py-8">
                      <EmptyState
                        title="Chưa có loại khoản thu"
                        description="Các loại phí dịch vụ, phí quản lý và quỹ tự nguyện sẽ hiển thị tại đây."
                      />
                    </td>
                  </tr>
                ) : (
                  feeTypes.map((ft) => (
                    <tr
                      key={ft.maLKT}
                      className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1C1917]">{ft.tenLKT}</div>
                        <div className="font-mono text-xs text-[#78716C]">{ft.maLKT}</div>
                        {ft.moTa && <div className="text-xs text-[#57534E] mt-0.5">{ft.moTa}</div>}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            LOAI_THU_BADGES[ft.loaiThu]
                          }`}
                        >
                          {LOAI_THU_LABELS[ft.loaiThu]}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 text-xs text-[#44403C]">
                        <div>{(ft.cachTinh && CACH_TINH_LABELS[ft.cachTinh]) ?? ft.cachTinh ?? '—'}</div>
                        <div className="text-[#78716C]">
                          {(ft.chuKyThu && CHU_KY_THU_LABELS[ft.chuKyThu]) ?? ft.chuKyThu ?? '—'}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-right font-mono text-xs font-bold text-[#092E2F] whitespace-nowrap">
                        {ft.loaiThu === 'TU_NGUYEN'
                          ? 'Tùy tâm'
                          : ft.cachTinh === 'THU_HO' || ft.cachTinh === 'THEO_CHI_SO'
                            ? 'Theo thông báo'
                            : formatVnd(ft.donGia)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            TRANG_THAI_KHOAN_THU_BADGES[ft.trangThai]
                          }`}
                        >
                          {TRANG_THAI_KHOAN_THU_LABELS[ft.trangThai]}
                        </span>
                      </td>
                      {canEdit && (
                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          {ft.loaiThu === 'BAT_BUOC' &&
                          ft.trangThai === 'HOAT_DONG' &&
                          ft.cachTinh !== 'THU_HO' &&
                          ft.cachTinh !== 'THEO_CHI_SO' ? (
                            <button
                              type="button"
                              onClick={() => setEditingPrice(ft)}
                              className="rounded-lg border border-[#F2D69E] bg-[#FDF4E3] px-2.5 py-1.5 text-xs font-medium text-[#8F6820] hover:bg-[#C9A25B] hover:text-[#092E2F] cursor-pointer transition-colors"
                            >
                              Sửa đơn giá
                            </button>
                          ) : (
                            <span className="text-xs text-[#78716C]">
                              {ft.trangThai === 'NGUNG'
                                ? 'Đã ngừng'
                                : ft.loaiThu === 'BAT_BUOC'
                                  ? 'Không cố định'
                                  : '—'}
                            </span>
                          )}
                        </td>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {/* Tab 3: Voluntary Campaigns */}
      {activeTab === 'campaigns' && (
        <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#092E2F]">Danh sách Đợt đóng góp tự nguyện</h3>
              <p className="text-xs text-[#57534E]">
                Các đợt đóng góp không phát sinh nợ bắt buộc mà được ghi nhận khi hộ gia đình ủng hộ tại quầy thu tiền.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-[#E2DACB] text-sm">
              <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                <tr>
                  <th className="px-4 py-3.5">Mã / Tên đợt đóng góp</th>
                  <th className="px-3 py-3.5">Quỹ liên kết</th>
                  <th className="px-3 py-3.5">Thời gian</th>
                  <th className="px-4 py-3.5">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {loadingBase ? (
                  <TableSkeletonRows rows={4} cols={4} />
                ) : campaigns.length === 0 ? (
                  <tr className="bg-[#FCFBF8]">
                    <td colSpan={4} className="px-6 py-8">
                      <EmptyState
                        title="Chưa có đợt đóng góp tự nguyện"
                        description="Nhấn + Đợt đóng góp để mở chiến dịch ủng hộ mới."
                      />
                    </td>
                  </tr>
                ) : (
                  campaigns.map((c) => (
                    <tr
                      key={c.maDT}
                      className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                    >
                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1C1917]">{c.tenDotThu}</div>
                        <div className="font-mono text-xs text-[#78716C]">
                          {c.maDT} · {c.kyThu}
                        </div>
                      </td>
                      <td className="px-3 py-3.5 text-xs text-[#44403C]">
                        <div>{(c.maLKT && feeTypeNameById.get(c.maLKT)) ?? c.maLKT ?? '—'}</div>
                        {c.maLKT && <div className="font-mono text-[11px] text-[#78716C]">{c.maLKT}</div>}
                      </td>
                      <td className="px-3 py-3.5 font-mono text-xs text-[#44403C] whitespace-nowrap">
                        {formatDate(c.ngayBatDau)} → {formatDate(c.hanNop)}
                      </td>
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            TRANG_THAI_DOT_THU_BADGES[c.trangThai]
                          }`}
                        >
                          {TRANG_THAI_DOT_THU_LABELS[c.trangThai]}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {editingPrice && canEdit && (
        <UpdateFeePriceModal
          feeType={editingPrice}
          onClose={() => setEditingPrice(null)}
          onUpdated={() => {
            setEditingPrice(null);
            void loadBaseData();
          }}
        />
      )}

      {createTypeOpen && canEdit && (
        <CreateFeeTypeModal
          onClose={() => setCreateTypeOpen(false)}
          onCreated={() => {
            setCreateTypeOpen(false);
            setActiveTab('types');
            void loadBaseData();
          }}
        />
      )}

      {createUtilityTypeOpen && canEdit && (
        <CreateUtilityFeeTypeModal
          onClose={() => setCreateUtilityTypeOpen(false)}
          onCreated={() => {
            setCreateUtilityTypeOpen(false);
            setActiveTab('types');
            void loadBaseData();
          }}
        />
      )}

      {createCampaignOpen && canEdit && (
        <CreateCampaignModal
          voluntaryTypes={feeTypes}
          onClose={() => setCreateCampaignOpen(false)}
          onCreated={() => {
            setCreateCampaignOpen(false);
            setActiveTab('campaigns');
            void loadBaseData();
          }}
        />
      )}

      {createPeriodOpen && canEdit && (
        <CreatePeriodModal
          onClose={() => setCreatePeriodOpen(false)}
          onCreated={(dot) => {
            setCreatePeriodOpen(false);
            setCreatedPeriods((prev) => [dot, ...prev.filter((p) => p.maDT !== dot.maDT)]);
            setGenerateModal({ open: true, maDT: dot.maDT });
          }}
        />
      )}

      {generateModal.open && canEdit && (
        <PeriodGenerateModal
          initialMaDT={generateModal.maDT}
          knownPeriods={generatablePeriods}
          onClose={() => setGenerateModal({ open: false })}
          onGenerated={(res) => {
            setGenerateModal({ open: false });
            setNoticeMaDT(res.maDT);
            setPageIndex(0);
            setActiveTab('notices');
            void loadBaseData();
            void loadNotices();
          }}
        />
      )}

      {detailMaTB && <NoticeDetailModal maTB={detailMaTB} onClose={() => setDetailMaTB(null)} />}

      <ConfirmModal
        open={deletePeriodTarget !== null}
        variant="danger"
        title={`Xóa kỳ thu ${deletePeriodTarget?.label ?? ''}?`}
        description="Kỳ thu cùng toàn bộ thông báo và dòng phí chưa thanh toán thuộc kỳ này sẽ bị xóa vĩnh viễn. Hệ thống sẽ chặn nếu kỳ thu đã khóa hoặc đã phát sinh giao dịch thanh toán."
        confirmLabel="Xóa kỳ thu"
        loading={deletingPeriod}
        onCancel={() => {
          if (!deletingPeriod) setDeletePeriodTarget(null);
        }}
        onConfirm={() => void handleConfirmDeletePeriod()}
      />

      <ConfirmModal
        open={lockPeriodTarget !== null}
        variant={lockPeriodTarget?.nextLocked ? 'warning' : 'primary'}
        title={
          lockPeriodTarget?.nextLocked
            ? `Khóa kỳ thu ${lockPeriodTarget.period.kyThu} (${lockPeriodTarget.period.maDT})?`
            : `Mở khóa kỳ thu ${lockPeriodTarget?.period.kyThu ?? ''} (${lockPeriodTarget?.period.maDT ?? ''})?`
        }
        description={
          lockPeriodTarget?.nextLocked
            ? 'Sau khi khóa, kế toán sẽ không thể phát hành thêm thông báo mới hoặc xóa kỳ thu này cho đến khi mở khóa lại.'
            : 'Sau khi mở khóa, kỳ thu sẽ chuyển về trạng thái mở để tiếp tục phát hành thông báo hoặc xóa kỳ (nếu chưa có phát sinh thanh toán).'
        }
        confirmLabel={lockPeriodTarget?.nextLocked ? 'Khóa kỳ thu' : 'Mở khóa kỳ thu'}
        loading={lockingPeriod}
        onCancel={() => {
          if (!lockingPeriod) setLockPeriodTarget(null);
        }}
        onConfirm={() => void handleConfirmLockPeriod()}
      />
    </div>
  );
}
