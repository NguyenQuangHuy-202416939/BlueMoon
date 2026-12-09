import { useCallback, useEffect, useMemo, useState } from 'react';
import { paymentService } from '../services';
import type { HouseholdDebtSummary } from '../types/fee';
import { getErrorMessage } from '../utils/error';
import { formatVnd } from '../utils/format';
import { HouseholdDebtCollectModal } from './modals/PaymentModals';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface PaymentsSectionProps {
  canEdit: boolean;
}

type DebtFilter = 'ALL' | 'IN_DEBT' | 'PAID';

export function PaymentsSection({ canEdit }: PaymentsSectionProps) {
  const toast = useToast();
  const [households, setHouseholds] = useState<HouseholdDebtSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerImgError, setBannerImgError] = useState(false);

  const [keyword, setKeyword] = useState('');
  const [debtFilter, setDebtFilter] = useState<DebtFilter>('ALL');
  const [oldHouseholdCode, setOldHouseholdCode] = useState('');
  const [selectedMaHGD, setSelectedMaHGD] = useState<string | null>(null);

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
    const q = keyword.trim().toLowerCase();
    return households.filter((h) => {
      const matchesKeyword =
        !q ||
        h.maHGD.toLowerCase().includes(q) ||
        h.tenHo.toLowerCase().includes(q) ||
        h.maCanHo.toLowerCase().includes(q) ||
        h.soCanHo.toLowerCase().includes(q) ||
        (h.tenChuHo?.toLowerCase().includes(q) ?? false) ||
        (h.soDienThoaiChuHo?.toLowerCase().includes(q) ?? false);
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

  return (
    <div className="space-y-6">
      {/* Header Banner */}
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
              'linear-gradient(90deg, #092E2F 32%, rgba(9, 46, 47, 0.93) 45%, rgba(9, 46, 47, 0.36) 68%, rgba(9, 46, 47, 0.08) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-sm">
                Thu tiền &amp; Công nợ hộ gia đình
              </h2>
              <span className="inline-flex items-center rounded-full border border-[#C9A25B]/50 bg-[#C9A25B]/20 backdrop-blur-sm px-3 py-0.5 font-mono text-xs font-semibold text-[#F4DDA9]">
                {debtorCount} hộ còn nợ · {formatVnd(totalDebtAmount)}
              </span>
              {!canEdit && (
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                  Chế độ chỉ xem
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
              Tra cứu công nợ từng hộ gia đình, xem trước thứ tự gạch nợ tự động theo kỳ cũ nhất và
              lập phiếu thu kết hợp đóng góp tự nguyện.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadHouseholds()}
              className="rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white disabled:opacity-60 cursor-pointer transition-colors"
            >
              Làm mới
            </button>
          </div>
        </div>
      </section>

      {/* Summary Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <button
          type="button"
          onClick={() => setDebtFilter('ALL')}
          className={`text-left rounded-2xl border p-4 sm:p-5 bg-[#EDF2F0] border-[#C8DAD4] text-[#092E2F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md ${
            debtFilter === 'ALL'
              ? 'ring-2 ring-[#0B3B3C] ring-offset-2 ring-offset-[#E6DFD3] shadow-md'
              : ''
          }`}
        >
          <div className="text-xs font-bold text-[#44403C]">Tổng hộ đang ở</div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold">{totalCount}</div>
          )}
          <div className="mt-1 text-[11px] text-[#57534E]">Hiển thị toàn bộ danh sách</div>
        </button>

        <button
          type="button"
          onClick={() => setDebtFilter('IN_DEBT')}
          className={`text-left rounded-2xl border p-4 sm:p-5 bg-[#FBECEF] border-[#F1C4CC] text-[#BE314F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md ${
            debtFilter === 'IN_DEBT'
              ? 'ring-2 ring-[#0B3B3C] ring-offset-2 ring-offset-[#E6DFD3] shadow-md'
              : ''
          }`}
        >
          <div className="text-xs font-bold text-[#44403C]">Hộ đang còn nợ</div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold">{debtorCount}</div>
          )}
          <div className="mt-1 text-[11px] text-[#57534E]">Nhấn để lọc hộ cần thu</div>
        </button>

        <button
          type="button"
          onClick={() => setDebtFilter('PAID')}
          className={`text-left rounded-2xl border p-4 sm:p-5 bg-[#E6F4EE] border-[#B3DEC9] text-[#0B5A48] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md ${
            debtFilter === 'PAID'
              ? 'ring-2 ring-[#0B3B3C] ring-offset-2 ring-offset-[#E6DFD3] shadow-md'
              : ''
          }`}
        >
          <div className="text-xs font-bold text-[#44403C]">Đã hoàn thành phí</div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-14" />
          ) : (
            <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold">{paidCount}</div>
          )}
          <div className="mt-1 text-[11px] text-[#57534E]">Dư nợ 0 đ (vẫn góp quỹ được)</div>
        </button>

        <div className="rounded-2xl border p-4 sm:p-5 bg-[#FDF4E3] border-[#F2D69E] text-[#8F6820]">
          <div className="text-xs font-bold text-[#44403C]">Tổng dư nợ toàn khu</div>
          {loading ? (
            <Skeleton className="mt-2 h-7 w-28" />
          ) : (
            <div className="mt-1 font-mono text-xl sm:text-2xl font-bold truncate">
              {formatVnd(totalDebtAmount)}
            </div>
          )}
          <div className="mt-1 text-[11px] text-[#57534E]">Tổng các khoản bắt buộc chưa nộp</div>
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
        <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm số phòng, mã hộ, tên hộ, chủ hộ, SĐT..."
              className="w-full sm:w-72 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            />

            <div className="inline-flex items-center gap-1.5">
              <input
                type="text"
                value={oldHouseholdCode}
                onChange={(e) => setOldHouseholdCode(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleLookupMovedOut();
                  }
                }}
                placeholder="Tra mã hộ cũ (VD: HGD001)"
                className="w-44 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3 py-2 font-mono text-xs text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
              />
              <button
                type="button"
                disabled={!oldHouseholdCode.trim()}
                onClick={handleLookupMovedOut}
                className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#E6DFD3] px-3 py-2 text-xs font-medium text-[#0B3B3C] disabled:opacity-50 cursor-pointer"
              >
                Mở hộ
              </button>
            </div>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1 self-start xl:self-auto">
            {(
              [
                { id: 'ALL', label: `Tất cả (${totalCount})` },
                { id: 'IN_DEBT', label: `Còn nợ (${debtorCount})` },
                { id: 'PAID', label: `Không nợ (${paidCount})` },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setDebtFilter(pill.id)}
                className={`rounded-full px-3 py-1 text-xs cursor-pointer transition-colors ${
                  debtFilter === pill.id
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
                      description="Thử xóa từ khóa tìm kiếm hoặc tra trực tiếp theo mã hộ cũ (HGD...) ở ô bên trên."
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
                      <button
                        type="button"
                        onClick={() => setSelectedMaHGD(h.maHGD)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
                          canEdit
                            ? 'border-[#C9A25B] bg-[#FDF4E3] text-[#092E2F] hover:bg-[#C9A25B]'
                            : 'border-[#D8CFC0] bg-white text-[#0B3B3C] hover:bg-[#F2EDE4]'
                        }`}
                      >
                        {canEdit ? 'Thu tiền / Chi tiết' : 'Xem công nợ'}
                      </button>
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
    </div>
  );
}
