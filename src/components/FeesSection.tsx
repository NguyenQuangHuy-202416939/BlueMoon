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
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface FeesSectionProps {
  canEdit: boolean;
}

type ActiveTab = 'notices' | 'types' | 'campaigns';
type NoticeStatusFilter = '' | TrangThaiThongBao;

export function FeesSection({ canEdit }: FeesSectionProps) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>('notices');
  const [bannerImgError, setBannerImgError] = useState(false);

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
  const [noticeStatus, setNoticeStatus] = useState<NoticeStatusFilter>('');
  const [pageIndex, setPageIndex] = useState(0);

  const [editingPrice, setEditingPrice] = useState<LoaiKhoanThuResponse | null>(null);
  const [createTypeOpen, setCreateTypeOpen] = useState(false);
  const [createCampaignOpen, setCreateCampaignOpen] = useState(false);
  const [createPeriodOpen, setCreatePeriodOpen] = useState(false);
  const [generateModal, setGenerateModal] = useState<{ open: boolean; maDT?: string }>({
    open: false,
  });
  const [detailMaTB, setDetailMaTB] = useState<string | null>(null);

  const loadBaseData = useCallback(async () => {
    setLoadingBase(true);
    setError(null);
    try {
      const [typesList, campaignsList] = await Promise.all([
        feeService.listTypes(),
        feeService.listCampaigns(),
      ]);
      setFeeTypes(typesList);
      setCampaigns(campaignsList);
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

  const activeTypesCount = feeTypes.filter((t) => t.trangThai === 'HOAT_DONG').length;
  const openCampaignsCount = campaigns.filter((c) => c.trangThai !== 'DA_KHOA').length;
  const notices = noticePage?.content ?? [];
  const totalNotices = noticePage?.totalElements ?? 0;

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="rounded-2xl bg-[#092E2F] border border-[#092E2F] p-6 sm:p-7 text-white relative overflow-hidden">
        {!bannerImgError && (
          <img
            src="/images/banner-overview.jpg"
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
              'linear-gradient(90deg, #092E2F 32%, rgba(9, 46, 47, 0.93) 45%, rgba(9, 46, 47, 0.36) 68%, rgba(9, 46, 47, 0.08) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-sm">
                Quản lý Khoản thu &amp; Thông báo phí
              </h2>
              <span className="inline-flex items-center rounded-full border border-[#C9A25B]/50 bg-[#C9A25B]/20 backdrop-blur-sm px-3 py-0.5 font-mono text-xs font-semibold text-[#F4DDA9]">
                {activeTypesCount} khoản đang dùng · {campaigns.length} đợt quỹ
              </span>
              {!canEdit && (
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                  Chế độ chỉ xem
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
              Thiết lập đơn giá dịch vụ, mở kỳ thu phí tháng, phát hành thông báo thu cho các hộ và
              quản lý các đợt đóng góp tự nguyện.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={loadingBase || loadingNotices}
              onClick={() => {
                void loadBaseData();
                void loadNotices();
              }}
              className="rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white disabled:opacity-60 cursor-pointer transition-colors"
            >
              Làm mới
            </button>

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => setCreateTypeOpen(true)}
                  className="rounded-full border border-white/25 bg-white/10 backdrop-blur-md hover:bg-white/20 px-3.5 py-2 text-xs sm:text-sm font-medium text-white cursor-pointer transition-colors"
                >
                  + Quỹ tự nguyện
                </button>
                <button
                  type="button"
                  onClick={() => setCreateCampaignOpen(true)}
                  className="rounded-full border border-[#C9A25B]/60 bg-[#092E2F]/60 backdrop-blur-md hover:bg-[#C9A25B]/25 px-3.5 py-2 text-xs sm:text-sm font-semibold text-[#F4DDA9] cursor-pointer transition-colors"
                >
                  + Đợt đóng góp
                </button>
                <button
                  type="button"
                  onClick={() => setCreatePeriodOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A25B] hover:bg-[#D4B06A] px-4 py-2 text-xs sm:text-sm font-bold text-[#092E2F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                >
                  + Lập kỳ thu tháng
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <FeeSummaryCard
          label="Thông báo thu"
          subtitle="Theo bộ lọc hiện tại"
          value={totalNotices}
          loading={loadingNotices}
          active={activeTab === 'notices'}
          onClick={() => setActiveTab('notices')}
          tone="bg-[#EDF2F0] border-[#C8DAD4] text-[#092E2F]"
          iconBg="bg-[#DCE7E3] text-[#0B3B3C]"
        />
        <FeeSummaryCard
          label="Khoản thu hoạt động"
          subtitle={`Tổng ${feeTypes.length} loại khoản thu`}
          value={activeTypesCount}
          loading={loadingBase}
          active={activeTab === 'types'}
          onClick={() => setActiveTab('types')}
          tone="bg-[#E6F4EE] border-[#B3DEC9] text-[#0B5A48]"
          iconBg="bg-[#CFEAD9] text-[#0B5A48]"
        />
        <FeeSummaryCard
          label="Đợt đóng góp quỹ"
          subtitle={`${openCampaignsCount} đợt đang nhận`}
          value={campaigns.length}
          loading={loadingBase}
          active={activeTab === 'campaigns'}
          onClick={() => setActiveTab('campaigns')}
          tone="bg-[#FDF4E3] border-[#F2D69E] text-[#8F6820]"
          iconBg="bg-[#F7E4BA] text-[#8F6820]"
        />
        <button
          type="button"
          disabled={!canEdit}
          onClick={() => setGenerateModal({ open: true })}
          className={`text-left rounded-2xl border p-4 sm:p-5 flex items-center justify-between gap-3 transition-all duration-200 ease-out ${
            canEdit
              ? 'bg-[#EBF0F8] border-[#C5D3EB] text-[#1E3A6D] cursor-pointer hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98]'
              : 'bg-[#F2EDE4] border-[#D8CFC0] text-[#78716C] cursor-default'
          }`}
        >
          <div className="min-w-0">
            <div className="text-xs font-bold text-[#44403C] truncate">Phát hành thông báo</div>
            <div className="mt-1 font-mono text-lg sm:text-xl font-bold truncate">
              {canEdit ? 'Xem trước / Tạo' : 'Chỉ xem'}
            </div>
            <div className="mt-1 text-[11px] text-[#57534E] truncate">
              {canEdit ? 'Chốt sổ phí theo kỳ tháng' : 'Chỉ Kế toán được phát hành'}
            </div>
          </div>
          <div className="h-11 w-11 rounded-full bg-[#D5E0F2] text-[#1E3A6D] flex items-center justify-center shrink-0">
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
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
                  <th className="px-3 py-3.5 text-right">Nợ cũ</th>
                  <th className="px-3 py-3.5 text-right">Tổng thông báo</th>
                  <th className="px-3 py-3.5">Trạng thái</th>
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

      {/* Tab 2: Fee Types */}
      {activeTab === 'types' && (
        <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#092E2F]">Danh mục Loại khoản thu</h3>
              <p className="text-xs text-[#57534E]">
                Khoản bắt buộc hàng tháng dùng đơn giá hiện hành khi tạo thông báo mới; khoản ngừng là hạng mục mở rộng v2.0.
              </p>
            </div>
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
                        {ft.loaiThu === 'BAT_BUOC' ? formatVnd(ft.donGia) : 'Tùy tâm'}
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
                          {ft.loaiThu === 'BAT_BUOC' ? (
                            <button
                              type="button"
                              onClick={() => setEditingPrice(ft)}
                              className="rounded-lg border border-[#F2D69E] bg-[#FDF4E3] px-2.5 py-1.5 text-xs font-medium text-[#8F6820] hover:bg-[#C9A25B] hover:text-[#092E2F] cursor-pointer transition-colors"
                            >
                              Sửa đơn giá
                            </button>
                          ) : (
                            <span className="text-xs text-[#78716C]">—</span>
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
          knownPeriods={knownPeriods}
          onClose={() => setGenerateModal({ open: false })}
          onGenerated={(res) => {
            setGenerateModal({ open: false });
            setNoticeMaDT(res.maDT);
            setPageIndex(0);
            setActiveTab('notices');
            void loadNotices();
          }}
        />
      )}

      {detailMaTB && <NoticeDetailModal maTB={detailMaTB} onClose={() => setDetailMaTB(null)} />}
    </div>
  );
}

function FeeSummaryCard({
  label,
  subtitle,
  value,
  loading,
  active,
  onClick,
  tone,
  iconBg,
}: {
  label: string;
  subtitle: string;
  value: number;
  loading: boolean;
  active: boolean;
  onClick: () => void;
  tone: string;
  iconBg: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left rounded-2xl border p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] ${tone} ${
        active ? 'ring-2 ring-[#0B3B3C] ring-offset-2 ring-offset-[#E6DFD3] shadow-md' : ''
      }`}
    >
      <div className="min-w-0">
        <div className="text-xs font-bold text-[#44403C] truncate">{label}</div>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-14" />
        ) : (
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold">{value}</div>
        )}
        <div className="mt-1 text-[11px] text-[#57534E] truncate">{subtitle}</div>
      </div>
      <div className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
        <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
        </svg>
      </div>
    </button>
  );
}
