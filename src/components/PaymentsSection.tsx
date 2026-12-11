import { useCallback, useEffect, useMemo, useState } from 'react';
import { paymentService, statisticsService } from '../services';
import type { HouseholdDebtSummary } from '../types/fee';
import { getBlobErrorMessage, getErrorMessage } from '../utils/error';
import { formatVnd } from '../utils/format';
import { DebtorContactModal, type DebtorContactTarget } from './modals/DebtorContactModal';
import { HouseholdDebtCollectModal } from './modals/PaymentModals';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface PaymentsSectionProps {
  canEdit: boolean;
}

type DebtFilter = 'ALL' | 'IN_DEBT' | 'PAID';
type QuickTool = 'none' | 'old-household' | 'receipt-pdf';

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function PaymentsSection({ canEdit }: PaymentsSectionProps) {
  const toast = useToast();
  const [households, setHouseholds] = useState<HouseholdDebtSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState('');
  const [debtFilter, setDebtFilter] = useState<DebtFilter>('ALL');
  const [activeTool, setActiveTool] = useState<QuickTool>('none');
  const [oldHouseholdCode, setOldHouseholdCode] = useState('');
  const [receiptCode, setReceiptCode] = useState('');
  const [receiptBusy, setReceiptBusy] = useState(false);
  const [exportingDebtors, setExportingDebtors] = useState(false);
  const [selectedMaHGD, setSelectedMaHGD] = useState<string | null>(null);
  const [contactTarget, setContactTarget] = useState<DebtorContactTarget | null>(null);

  const loadHouseholds = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await paymentService.searchHouseholds();
      setHouseholds(list);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadHouseholds();
  }, [loadHouseholds]);

  const totalCount = households.length;
  const debtorCount = households.filter((h) => h.tongNo > 0).length;
  const paidCount = totalCount - debtorCount;
  const totalDebtAmount = households.reduce((sum, h) => sum + (h.tongNo ?? 0), 0);

  const filtered = useMemo(() => {
    const q = normalizeText(keyword);
    return households.filter((h) => {
      const hay = normalizeText(
        `${h.maHGD} ${h.tenHo} ${h.maCanHo} ${h.soCanHo} ${h.tenChuHo ?? ''} ${h.soDienThoaiChuHo ?? ''}`,
      );
      const matchesKeyword = !q || hay.includes(q);
      const matchesDebt =
        debtFilter === 'ALL' ||
        (debtFilter === 'IN_DEBT' && h.tongNo > 0) ||
        (debtFilter === 'PAID' && h.tongNo <= 0);
      return matchesKeyword && matchesDebt;
    });
  }, [households, keyword, debtFilter]);

  function handleLookupMovedOut() {
    const code = oldHouseholdCode.trim().toUpperCase();
    if (!code) return;
    setSelectedMaHGD(code);
  }

  async function handleOpenReceiptByCode() {
    const code = receiptCode.trim().toUpperCase();
    if (!code || receiptBusy) return;
    setReceiptBusy(true);
    try {
      await paymentService.openReceiptPdf(code);
    } catch (err) {
      toast.error(
        await getBlobErrorMessage(err, `Không tìm thấy hoặc không mở được phiếu thu ${code}`),
      );
    } finally {
      setReceiptBusy(false);
    }
  }

  async function handleExportDebtorsExcel() {
    if (exportingDebtors) return;
    setExportingDebtors(true);
    try {
      await statisticsService.exportDebtorsExcel({
        keyword: keyword.trim() || undefined,
      });
      toast.success('Đã xuất danh sách hộ còn nợ ra tệp Excel');
    } catch (err) {
      toast.error(await getBlobErrorMessage(err));
    } finally {
      setExportingDebtors(false);
    }
  }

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
                d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z"
              />
            </svg>
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-bold tracking-tight text-[#092E2F]">
                Thu tiền &amp; Công nợ hộ gia đình
              </h2>
              {!canEdit && (
                <span className="inline-flex items-center rounded-full border border-[#D8CFC0] bg-[#F2EDE4] px-2.5 py-0.5 text-[11px] font-medium text-[#57534E]">
                  Chỉ xem
                </span>
              )}
            </div>
            <p className="text-xs text-[#57534E] truncate">
              Gạch nợ tự động theo kỳ cũ nhất, thu đóng góp tự nguyện và xuất phiếu thu PDF
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={exportingDebtors}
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
            <span>{exportingDebtors ? 'Đang xuất...' : 'Xuất Excel hộ nợ'}</span>
          </button>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadHouseholds()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3.5 py-2 text-xs sm:text-sm font-medium text-[#44403C] disabled:opacity-60 cursor-pointer transition-colors"
          >
            <svg
              className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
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

      {/* Interactive KPI Filter Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <button
          type="button"
          onClick={() => setDebtFilter('ALL')}
          className={`text-left rounded-2xl border p-4 bg-[#FCFBF8] hover:bg-[#F4EFE6] cursor-pointer transition-all duration-200 ${
            debtFilter === 'ALL'
              ? 'border-[#092E2F] ring-2 ring-[#092E2F]/15 shadow-sm'
              : 'border-[#D8CFC0]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#57534E]">Tổng hộ đang ở</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#092E2F]" />
          </div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <div className="mt-1.5 font-mono text-2xl font-bold text-[#092E2F]">{totalCount}</div>
          )}
        </button>

        <button
          type="button"
          onClick={() => setDebtFilter(debtFilter === 'IN_DEBT' ? 'ALL' : 'IN_DEBT')}
          className={`text-left rounded-2xl border p-4 bg-[#FCFBF8] hover:bg-[#FBECEF]/60 cursor-pointer transition-all duration-200 ${
            debtFilter === 'IN_DEBT'
              ? 'border-[#BE314F] ring-2 ring-[#BE314F]/15 bg-[#FBECEF]/50 shadow-sm'
              : 'border-[#D8CFC0]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#57534E]">Hộ đang còn nợ</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#BE314F]" />
          </div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <div className="mt-1.5 font-mono text-2xl font-bold text-[#BE314F]">{debtorCount}</div>
          )}
        </button>

        <button
          type="button"
          onClick={() => setDebtFilter(debtFilter === 'PAID' ? 'ALL' : 'PAID')}
          className={`text-left rounded-2xl border p-4 bg-[#FCFBF8] hover:bg-[#E6F4EE]/60 cursor-pointer transition-all duration-200 ${
            debtFilter === 'PAID'
              ? 'border-[#0B5A48] ring-2 ring-[#0B5A48]/15 bg-[#E6F4EE]/50 shadow-sm'
              : 'border-[#D8CFC0]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#57534E]">Đã hoàn thành phí</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#0B5A48]" />
          </div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <div className="mt-1.5 font-mono text-2xl font-bold text-[#0B5A48]">{paidCount}</div>
          )}
        </button>

        <div className="rounded-2xl border border-[#F2D69E] bg-[#FDF4E3]/70 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#8F6820]">Tổng dư nợ toàn khu</span>
            <span className="h-2.5 w-2.5 rounded-full bg-[#C9A25B]" />
          </div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-28" />
          ) : (
            <div className="mt-1.5 font-mono text-xl sm:text-2xl font-bold text-[#8F6820] truncate">
              {formatVnd(totalDebtAmount)}
            </div>
          )}
        </div>
      </section>

      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FBECEF] border border-[#F1C4CC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm font-medium text-[#BE314F]">{error}</p>
          <button
            type="button"
            onClick={() => void loadHouseholds()}
            className="rounded-full bg-[#BE314F] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Table Section */}
      <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
        {/* Clean Single-Row Toolbar */}
        <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-3.5 flex flex-col md:flex-row md:items-center md:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative w-full sm:w-80">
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
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm số phòng, mã hộ, tên hộ, chủ hộ, SĐT..."
                className="w-full rounded-xl border border-[#D8CFC0] bg-white pl-9 pr-8 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:border-[#0B3B3C] focus:outline-none"
              />
              {keyword && (
                <button
                  type="button"
                  onClick={() => setKeyword('')}
                  aria-label="Xóa tìm kiếm"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-xs text-[#78716C] hover:text-[#1C1917] cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {debtFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setDebtFilter('ALL')}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#0B3B3C]/25 bg-[#EDF2F0] px-3 py-1 text-xs font-semibold text-[#092E2F] hover:bg-[#DCE7E3] cursor-pointer transition-colors"
              >
                <span>{debtFilter === 'IN_DEBT' ? 'Đang lọc: Hộ còn nợ' : 'Đang lọc: Hoàn thành phí'}</span>
                <span className="text-[10px]">✕</span>
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() =>
                setActiveTool((prev) => (prev === 'old-household' ? 'none' : 'old-household'))
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                activeTool === 'old-household'
                  ? 'border-[#092E2F] bg-[#092E2F] text-white'
                  : 'border-[#D8CFC0] bg-white text-[#44403C] hover:bg-[#EAE2D3]'
              }`}
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 9V5.25A2.25 2.25 0 0110.5 3h6a2.25 2.25 0 012.25 2.25v13.5A2.25 2.25 0 0116.5 21h-6a2.25 2.25 0 01-2.25-2.25V15m-3 0l3-3m0 0l-3-3m3 3H2.25" />
              </svg>
              <span>Tra hộ đã chuyển đi</span>
            </button>

            <button
              type="button"
              onClick={() =>
                setActiveTool((prev) => (prev === 'receipt-pdf' ? 'none' : 'receipt-pdf'))
              }
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                activeTool === 'receipt-pdf'
                  ? 'border-[#092E2F] bg-[#092E2F] text-white'
                  : 'border-[#D8CFC0] bg-white text-[#44403C] hover:bg-[#EAE2D3]'
              }`}
            >
              <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
              <span>Mở nhanh phiếu PDF</span>
            </button>
          </div>
        </div>

        {/* Expandable Quick Utility Bar */}
        {activeTool === 'old-household' && (
          <div className="bg-[#FAF7F0] border-b border-[#D8CFC0] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs text-[#57534E]">
              Nhập mã hộ đã chuyển đi (VD: <span className="font-mono font-semibold">HGD002</span>) để kiểm tra và thu nợ cũ:
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={oldHouseholdCode}
                onChange={(e) => setOldHouseholdCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookupMovedOut();
                  }
                }}
                placeholder="VD: HGD001"
                className="w-44 rounded-lg border border-[#D8CFC0] bg-white px-3 py-1.5 font-mono text-xs text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
              <button
                type="button"
                disabled={!oldHouseholdCode.trim()}
                onClick={handleLookupMovedOut}
                className="rounded-lg bg-[#0B3B3C] hover:bg-[#124E4F] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                Mở hồ sơ hộ
              </button>
            </div>
          </div>
        )}

        {activeTool === 'receipt-pdf' && (
          <div className="bg-[#FAF7F0] border-b border-[#D8CFC0] px-4 sm:px-5 py-3 flex flex-wrap items-center justify-between gap-2.5">
            <span className="text-xs text-[#57534E]">
              Nhập mã phiếu thu (VD: <span className="font-mono font-semibold">TT20261010_01</span>) để xem hoặc in phiếu thu PDF:
            </span>
            <div className="flex items-center gap-2">
              <input
                type="text"
                autoFocus
                value={receiptCode}
                onChange={(e) => setReceiptCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    void handleOpenReceiptByCode();
                  }
                }}
                placeholder="VD: TT20261010_01"
                className="w-48 rounded-lg border border-[#D8CFC0] bg-white px-3 py-1.5 font-mono text-xs text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
              <button
                type="button"
                disabled={!receiptCode.trim() || receiptBusy}
                onClick={() => void handleOpenReceiptByCode()}
                className="rounded-lg bg-[#0B3B3C] hover:bg-[#124E4F] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {receiptBusy ? 'Đang mở...' : 'Mở phiếu PDF'}
              </button>
            </div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full divide-y divide-[#E2DACB] text-sm">
            <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
              <tr>
                <th className="px-4 py-3.5">Căn hộ</th>
                <th className="px-3 py-3.5">Hộ gia đình</th>
                <th className="px-3 py-3.5">Chủ hộ &amp; Liên hệ</th>
                <th className="px-3 py-3.5 text-right">Tổng công nợ</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {loading ? (
                <TableSkeletonRows rows={6} cols={5} />
              ) : filtered.length === 0 ? (
                <tr className="bg-[#FCFBF8]">
                  <td colSpan={5} className="px-6 py-8">
                    <EmptyState
                      title="Không có hộ gia đình phù hợp"
                      description="Thử xóa từ khóa tìm kiếm hoặc dùng nút Tra hộ đã chuyển đi ở góc trên."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((h) => (
                  <tr
                    key={h.maHGD}
                    className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-semibold text-[#092E2F]">Phòng {h.soCanHo}</div>
                      <div className="font-mono text-xs text-[#78716C]">
                        Tầng {h.tang} · {h.maCanHo}
                      </div>
                    </td>
                    <td className="px-3 py-3.5">
                      <div className="font-semibold text-[#1C1917]">{h.tenHo}</div>
                      <div className="font-mono text-xs text-[#78716C]">{h.maHGD}</div>
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <div className="text-sm text-[#1C1917]">{h.tenChuHo || '—'}</div>
                      <div className="font-mono text-xs text-[#78716C]">
                        {h.soDienThoaiChuHo || '—'}
                      </div>
                    </td>
                    <td className="px-3 py-3.5 text-right whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 font-mono text-xs font-bold ${
                          h.tongNo > 0
                            ? 'bg-[#FBECEF] text-[#BE314F] border-[#F1C4CC]'
                            : 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]'
                        }`}
                      >
                        {formatVnd(h.tongNo)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        {h.tongNo > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              setContactTarget({
                                maHGD: h.maHGD,
                                tenHo: h.tenHo,
                                soCanHo: h.soCanHo,
                                tenChuHo: h.tenChuHo,
                                soDienThoaiChuHo: h.soDienThoaiChuHo,
                                tongNo: h.tongNo,
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-lg border border-[#D8CFC0] bg-white hover:bg-[#E6F4EE] hover:border-[#B3DEC9] hover:text-[#0B5A48] px-2.5 py-1.5 text-xs font-medium text-[#44403C] cursor-pointer transition-colors"
                          >
                            <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z" />
                            </svg>
                            <span>Liên hệ</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedMaHGD(h.maHGD)}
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
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {selectedMaHGD && (
        <HouseholdDebtCollectModal
          maHGD={selectedMaHGD}
          canCollect={canEdit}
          onClose={() => setSelectedMaHGD(null)}
          onCollected={() => {
            void loadHouseholds();
          }}
        />
      )}

      {contactTarget && (
        <DebtorContactModal target={contactTarget} onClose={() => setContactTarget(null)} />
      )}
    </div>
  );
}
