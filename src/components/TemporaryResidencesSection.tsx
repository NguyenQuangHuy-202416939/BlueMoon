import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { apartmentService, residentService, temporaryResidenceService } from '../services';
import type {
  CanHoResponse,
  LoaiKhaiBao,
  NhanKhauResponse,
  TamTruTamVangResponse,
  TrangThaiKhaiBao,
} from '../types/resident';
import {
  LOAI_KHAI_BAO_BADGES,
  LOAI_KHAI_BAO_LABELS,
  TRANG_THAI_KHAI_BAO_BADGES,
  TRANG_THAI_KHAI_BAO_LABELS,
} from '../constants/labels';
import { getBlobErrorMessage, getErrorMessage } from '../utils/error';
import {
  CreateTemporaryResidenceModal,
  TemporaryResidenceEndDateModal,
  TemporaryResidenceStatusModal,
} from './modals/TemporaryResidenceModals';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface TemporaryResidencesSectionProps {
  canEdit: boolean;
}

type TypeFilter = 'ALL' | LoaiKhaiBao;
type StatusFilter = 'ALL' | TrangThaiKhaiBao;

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function TemporaryResidencesSection({ canEdit }: TemporaryResidencesSectionProps) {
  const toast = useToast();
  const [records, setRecords] = useState<TamTruTamVangResponse[]>([]);
  const [residents, setResidents] = useState<NhanKhauResponse[]>([]);
  const [apartments, setApartments] = useState<CanHoResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerImgError, setBannerImgError] = useState(false);

  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [createOpen, setCreateOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<TamTruTamVangResponse | null>(null);
  const [endDateTarget, setEndDateTarget] = useState<TamTruTamVangResponse | null>(null);

  const tableSectionRef = useRef<HTMLDivElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [list, resList, aptList] = await Promise.all([
        temporaryResidenceService.search(),
        residentService.search(),
        apartmentService.search(),
      ]);
      setRecords(list);
      setResidents(resList);
      setApartments(aptList);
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

  const totalCount = records.length;
  const tamTruCount = records.filter((r) => r.loaiKhaiBao === 'TAM_TRU').length;
  const tamVangCount = records.filter((r) => r.loaiKhaiBao === 'TAM_VANG').length;
  const activeCount = records.filter((r) => r.trangThai === 'HIEU_LUC').length;

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return records.filter((r) => {
      const matchesKeyword =
        !q ||
        r.hoTen.toLowerCase().includes(q) ||
        r.maCuDan.toLowerCase().includes(q) ||
        (r.soCCCD?.toLowerCase().includes(q) ?? false) ||
        (r.diaChiLienQuan?.toLowerCase().includes(q) ?? false) ||
        (r.lyDo?.toLowerCase().includes(q) ?? false);
      const matchesType = typeFilter === 'ALL' || r.loaiKhaiBao === typeFilter;
      const matchesStatus = statusFilter === 'ALL' || r.trangThai === statusFilter;
      return matchesKeyword && matchesType && matchesStatus;
    });
  }, [records, keyword, typeFilter, statusFilter]);

  async function handleExportExcel() {
    setExporting(true);
    try {
      await temporaryResidenceService.exportExcel({
        loaiKhaiBao: typeFilter === 'ALL' ? undefined : typeFilter,
        trangThai: statusFilter === 'ALL' ? undefined : statusFilter,
        keyword,
      });
      toast.success('Đã xuất danh sách tạm trú / tạm vắng ra tệp Excel');
    } catch (err) {
      toast.error(await getBlobErrorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  function applyCardFilter(nextType: TypeFilter, nextStatus: StatusFilter) {
    setTypeFilter(nextType);
    setStatusFilter(nextStatus);
    tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  return (
    <div className="space-y-6">
      {/* Header Banner with Luxury Condominium Management Office Photo */}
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
              'linear-gradient(90deg, #092E2F 32%, rgba(9, 46, 47, 0.93) 45%, rgba(9, 46, 47, 0.35) 68%, rgba(9, 46, 47, 0.08) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-sm">
                Quản lý Tạm trú &amp; Tạm vắng
              </h2>
              <span className="inline-flex items-center rounded-full border border-[#C9A25B]/50 bg-[#C9A25B]/20 backdrop-blur-sm px-3 py-0.5 font-mono text-xs font-semibold text-[#F4DDA9]">
                {filtered.length} / {totalCount} phiếu
              </span>
              {!canEdit && (
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                  Chế độ chỉ xem
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
              Tiếp nhận khai báo tạm trú cho khách/người mới đến, tạm vắng cho cư dân đi xa và theo
              dõi hiệu lực từng phiếu.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadData()}
              className="rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white disabled:opacity-60 cursor-pointer transition-colors"
            >
              Làm mới
            </button>

            <button
              type="button"
              disabled={loading || exporting}
              onClick={() => void handleExportExcel()}
              className="rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white disabled:opacity-60 cursor-pointer transition-colors"
            >
              {exporting ? 'Đang xuất...' : 'Xuất Excel'}
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A25B] hover:bg-[#D4B06A] px-4 py-2 text-xs sm:text-sm font-bold text-[#092E2F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Lập phiếu khai báo
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Stat Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <InteractiveStatCard
          label="Tổng số phiếu"
          subtitle="Xem toàn bộ khai báo"
          value={totalCount}
          loading={loading}
          active={typeFilter === 'ALL' && statusFilter === 'ALL'}
          onClick={() => applyCardFilter('ALL', 'ALL')}
          tone="bg-[#EDF2F0] border-[#C8DAD4] text-[#092E2F]"
          iconBg="bg-[#DCE7E3] text-[#0B3B3C]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          }
        />
        <InteractiveStatCard
          label="Đang hiệu lực"
          subtitle="Phiếu còn thời hạn"
          value={activeCount}
          loading={loading}
          active={typeFilter === 'ALL' && statusFilter === 'HIEU_LUC'}
          onClick={() => applyCardFilter('ALL', 'HIEU_LUC')}
          tone="bg-[#E6F4EE] border-[#B3DEC9] text-[#0B5A48]"
          iconBg="bg-[#CFEAD9] text-[#0B5A48]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <InteractiveStatCard
          label="Phiếu Tạm trú"
          subtitle="Khách / người đến ở"
          value={tamTruCount}
          loading={loading}
          active={typeFilter === 'TAM_TRU' && statusFilter === 'ALL'}
          onClick={() => applyCardFilter('TAM_TRU', 'ALL')}
          tone="bg-[#EBF0F8] border-[#C5D3EB] text-[#1E3A6D]"
          iconBg="bg-[#D5E0F2] text-[#1E3A6D]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M18 7.5v3m0 0v3m0-3h3m-3 0h-3m-2.25-4.125a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zM3 19.235v-.11a6.375 6.375 0 0112.75 0v.109A12.318 12.318 0 019.374 21c-2.331 0-4.512-.645-6.374-1.766z" />
            </svg>
          }
        />
        <InteractiveStatCard
          label="Phiếu Tạm vắng"
          subtitle="Cư dân vắng mặt"
          value={tamVangCount}
          loading={loading}
          active={typeFilter === 'TAM_VANG' && statusFilter === 'ALL'}
          onClick={() => applyCardFilter('TAM_VANG', 'ALL')}
          tone="bg-[#FDEEE7] border-[#F3CBB6] text-[#B8501A]"
          iconBg="bg-[#F8DACB] text-[#B8501A]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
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
            onClick={() => void loadData()}
            className="rounded-full bg-[#BE314F] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Filter Toolbar & Table */}
      <section
        ref={tableSectionRef}
        className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]"
      >
        <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <input
              type="text"
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              placeholder="Tìm họ tên, CCCD, mã CD, địa chỉ, lý do..."
              className="w-full sm:w-72 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            />

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
              aria-label="Lọc loại khai báo"
              className="rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3 py-2 text-sm text-[#44403C] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            >
              <option value="ALL">Tất cả loại</option>
              <option value="TAM_TRU">Tạm trú</option>
              <option value="TAM_VANG">Tạm vắng</option>
            </select>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1 self-start xl:self-auto">
            {(
              [
                { id: 'ALL', label: 'Tất cả' },
                { id: 'HIEU_LUC', label: 'Hiệu lực' },
                { id: 'HET_HAN', label: 'Hết hạn' },
                { id: 'DA_HUY', label: 'Đã hủy' },
              ] as const
            ).map((pill) => (
              <button
                key={pill.id}
                type="button"
                onClick={() => setStatusFilter(pill.id)}
                className={`rounded-full px-3 py-1 text-xs cursor-pointer transition-colors ${
                  statusFilter === pill.id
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
                <th className="px-4 py-3.5">Mã phiếu / Loại</th>
                <th className="px-3 py-3.5">Cư dân</th>
                <th className="px-3 py-3.5">Thời hạn</th>
                <th className="px-3 py-3.5">Địa chỉ &amp; Lý do chi tiết</th>
                <th className="px-3 py-3.5">Trạng thái</th>
                {canEdit && <th className="px-4 py-3.5 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {loading ? (
                <TableSkeletonRows rows={5} cols={canEdit ? 6 : 5} />
              ) : filtered.length === 0 ? (
                <tr className="bg-[#FCFBF8]">
                  <td colSpan={canEdit ? 6 : 5} className="px-6 py-8">
                    <EmptyState
                      title="Không có phiếu khai báo phù hợp"
                      description="Các phiếu đăng ký tạm trú và tạm vắng sẽ hiển thị tại đây."
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    key={item.maKhaiBao}
                    className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors align-top"
                  >
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <div className="font-mono text-xs font-semibold text-[#0B3B3C]">
                        #{item.maKhaiBao}
                      </div>
                      <span
                        className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                          LOAI_KHAI_BAO_BADGES[item.loaiKhaiBao]
                        }`}
                      >
                        {LOAI_KHAI_BAO_LABELS[item.loaiKhaiBao]}
                      </span>
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <div className="font-semibold text-[#1C1917]">{item.hoTen}</div>
                      <div className="font-mono text-xs text-[#78716C]">
                        {item.maCuDan}
                        {item.soCCCD ? ` · ${item.soCCCD}` : ''}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 font-mono text-xs text-[#44403C] whitespace-nowrap">
                      <div>Từ: {formatDate(item.ngayBatDau)}</div>
                      <div>Đến: {formatDate(item.ngayKetThuc)}</div>
                    </td>

                    <td className="px-3 py-3.5 text-xs text-[#44403C] max-w-[320px] space-y-1">
                      <div className="text-[#1C1917]">
                        <span className="font-semibold text-[#0B3B3C]">Địa chỉ: </span>
                        {item.diaChiLienQuan || '—'}
                      </div>
                      <div className="text-[#57534E]">
                        <span className="font-semibold text-[#44403C]">Lý do: </span>
                        {item.lyDo || '—'}
                      </div>
                    </td>

                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          TRANG_THAI_KHAI_BAO_BADGES[item.trangThai]
                        }`}
                      >
                        {TRANG_THAI_KHAI_BAO_LABELS[item.trangThai]}
                      </span>
                    </td>

                    {canEdit && (
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {item.trangThai !== 'DA_HUY' && (
                            <button
                              type="button"
                              onClick={() => setEndDateTarget(item)}
                              className="rounded-lg border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B3B3C] hover:bg-[#F2EDE4] cursor-pointer transition-colors"
                            >
                              Sửa hạn
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setStatusTarget(item)}
                            className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                              item.trangThai === 'DA_HUY'
                                ? 'border-[#B3DEC9] bg-[#E6F4EE] text-[#0B5A48] hover:bg-[#0B5A48] hover:text-white'
                                : 'border-[#F1C4CC] bg-[#FBECEF] text-[#BE314F] hover:bg-[#BE314F] hover:text-white'
                            }`}
                          >
                            {item.trangThai === 'DA_HUY' ? 'Khôi phục' : 'Hủy phiếu'}
                          </button>
                        </div>
                      </td>
                    )}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {createOpen && canEdit && (
        <CreateTemporaryResidenceModal
          residents={residents}
          apartments={apartments}
          onClose={() => setCreateOpen(false)}
          onCreated={() => {
            setCreateOpen(false);
            void loadData();
          }}
        />
      )}

      {statusTarget && canEdit && (
        <TemporaryResidenceStatusModal
          record={statusTarget}
          onClose={() => setStatusTarget(null)}
          onUpdated={() => {
            setStatusTarget(null);
            void loadData();
          }}
        />
      )}

      {endDateTarget && canEdit && (
        <TemporaryResidenceEndDateModal
          record={endDateTarget}
          onClose={() => setEndDateTarget(null)}
          onUpdated={() => {
            setEndDateTarget(null);
            void loadData();
          }}
        />
      )}
    </div>
  );
}

function InteractiveStatCard({
  label,
  subtitle,
  value,
  loading,
  active,
  onClick,
  tone,
  iconBg,
  icon,
}: {
  label: string;
  subtitle: string;
  value: number;
  loading: boolean;
  active: boolean;
  onClick: () => void;
  tone: string;
  iconBg: string;
  icon: ReactNode;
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
        <div className="flex items-center gap-1.5">
          <span className="text-xs font-bold text-[#44403C] truncate">{label}</span>
          {active && (
            <span className="rounded-full bg-[#0B3B3C] px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-white shrink-0">
              Đang lọc
            </span>
          )}
        </div>
        {loading ? (
          <Skeleton className="mt-2 h-7 w-14" />
        ) : (
          <div className="mt-1 font-mono text-2xl sm:text-3xl font-bold">{value}</div>
        )}
        <div className="mt-1 text-[11px] text-[#57534E] truncate">{subtitle}</div>
      </div>
      <div className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
        {icon}
      </div>
    </button>
  );
}
