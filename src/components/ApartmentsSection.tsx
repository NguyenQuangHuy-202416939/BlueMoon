import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { apartmentService } from '../services';
import type { CanHoResponse, TrangThaiCanHo } from '../types/resident';
import {
  LOAI_CAN_HO_OPTIONS,
  TRANG_THAI_CAN_HO_BADGES,
  TRANG_THAI_CAN_HO_LABELS,
} from '../constants/labels';
import { getErrorMessage } from '../utils/error';
import {
  ApartmentDetailModal,
  ApartmentFormModal,
  ApartmentStatusModal,
} from './modals/ApartmentModals';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface ApartmentsSectionProps {
  canEdit: boolean;
}

type StatusFilter = 'ALL' | TrangThaiCanHo;

export function ApartmentsSection({ canEdit }: ApartmentsSectionProps) {
  const toast = useToast();
  const [apartments, setApartments] = useState<CanHoResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [bannerImgError, setBannerImgError] = useState(false);

  const [keyword, setKeyword] = useState('');
  const [tangFilter, setTangFilter] = useState('');
  const [loaiFilter, setLoaiFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [formModalState, setFormModalState] = useState<{
    open: boolean;
    editing: CanHoResponse | null;
  }>({ open: false, editing: null });
  const [detailMaCanHo, setDetailMaCanHo] = useState<string | null>(null);
  const [statusModalTarget, setStatusModalTarget] = useState<CanHoResponse | null>(null);

  const tableSectionRef = useRef<HTMLDivElement>(null);

  const loadApartments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await apartmentService.search();
      setApartments(data);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadApartments();
  }, [loadApartments]);

  const floors = useMemo(() => {
    const set = new Set<number>();
    apartments.forEach((a) => set.add(a.tang));
    return Array.from(set).sort((a, b) => a - b);
  }, [apartments]);

  const apartmentTypes = useMemo(() => {
    const set = new Set<string>(LOAI_CAN_HO_OPTIONS);
    apartments.forEach((a) => {
      if (a.loaiCanHo) set.add(a.loaiCanHo);
    });
    return Array.from(set);
  }, [apartments]);

  const totalCount = apartments.length;
  const occupiedCount = apartments.filter((a) => a.trangThai === 'DANG_O').length;
  const vacantCount = apartments.filter((a) => a.trangThai === 'TRONG').length;
  const rentedCount = apartments.filter((a) => a.trangThai === 'CHO_THUE').length;
  const suspendedCount = apartments.filter((a) => a.trangThai === 'NGUNG_SU_DUNG').length;

  const filtered = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return apartments.filter((c) => {
      const matchesKeyword =
        !q ||
        c.maCanHo.toLowerCase().includes(q) ||
        c.soCanHo.toLowerCase().includes(q) ||
        (c.tenChuHo?.toLowerCase().includes(q) ?? false);
      const matchesTang = !tangFilter || String(c.tang) === tangFilter;
      const matchesLoai = !loaiFilter || c.loaiCanHo === loaiFilter;
      const matchesStatus = statusFilter === 'ALL' || c.trangThai === statusFilter;
      return matchesKeyword && matchesTang && matchesLoai && matchesStatus;
    });
  }, [apartments, keyword, tangFilter, loaiFilter, statusFilter]);

  const hasActiveFilter =
    keyword.trim() !== '' || tangFilter !== '' || loaiFilter !== '' || statusFilter !== 'ALL';

  function resetFilters() {
    setKeyword('');
    setTangFilter('');
    setLoaiFilter('');
    setStatusFilter('ALL');
  }

  function handleSelectCardStatus(next: StatusFilter) {
    setStatusFilter(next);
    tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  return (
    <div className="space-y-6">
      {/* Header Banner with Twilight Luxury High-Rise Tower Photo */}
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
              'linear-gradient(90deg, #092E2F 32%, rgba(9, 46, 47, 0.93) 45%, rgba(9, 46, 47, 0.35) 68%, rgba(9, 46, 47, 0.08) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-sm">
                Quản lý Căn hộ
              </h2>
              <span className="inline-flex items-center rounded-full border border-[#C9A25B]/50 bg-[#C9A25B]/20 backdrop-blur-sm px-3 py-0.5 font-mono text-xs font-semibold text-[#F4DDA9]">
                {filtered.length} / {totalCount} căn hộ
              </span>
              {!canEdit && (
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                  Chế độ chỉ xem
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
              Theo dõi danh mục căn hộ, diện tích, hộ gia đình đang cư trú và quản lý trạng thái sử
              dụng theo quy chuẩn tòa nhà BlueMoon.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadApartments()}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/20 hover:bg-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white disabled:opacity-60 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
            >
              Làm mới
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={() => setFormModalState({ open: true, editing: null })}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A25B] hover:bg-[#D4B06A] px-4 py-2 text-xs sm:text-sm font-bold text-[#092E2F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
              >
                <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Thêm căn hộ
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Stat Cards — Click directly to filter apartments below */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <InteractiveStatCard
          label="Tổng căn hộ"
          subtitle="Xem toàn bộ căn hộ"
          value={totalCount}
          loading={loading}
          active={statusFilter === 'ALL'}
          onClick={() => handleSelectCardStatus('ALL')}
          cardClass="bg-[#EDF2F0] border-[#C8DAD4]"
          valueClass="text-[#092E2F]"
          iconBg="bg-[#DCE7E3] text-[#0B3B3C]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 21h16.5M4.5 3h15M5.25 3v18m13.5-18v18M9 6.75h1.5m-1.5 3h1.5m-1.5 3h1.5m3-6H15m-1.5 3H15m-1.5 3H15M9 21v-3.375c0-.621.504-1.125 1.125-1.125h3.75c.621 0 1.125.504 1.125 1.125V21" />
            </svg>
          }
        />
        <InteractiveStatCard
          label="Đang ở"
          subtitle="Căn hộ có hộ cư trú"
          value={occupiedCount}
          loading={loading}
          active={statusFilter === 'DANG_O'}
          onClick={() => handleSelectCardStatus('DANG_O')}
          cardClass="bg-[#E6F4EE] border-[#B3DEC9]"
          valueClass="text-[#0B5A48]"
          iconBg="bg-[#CFEAD9] text-[#0B5A48]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
          }
        />
        <InteractiveStatCard
          label="Còn trống"
          subtitle="Chưa có người ở"
          value={vacantCount}
          loading={loading}
          active={statusFilter === 'TRONG'}
          onClick={() => handleSelectCardStatus('TRONG')}
          cardClass="bg-[#FDF4E3] border-[#F2D69E]"
          valueClass="text-[#8F6820]"
          iconBg="bg-[#F7E4BA] text-[#8F6820]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
            </svg>
          }
        />
        <InteractiveStatCard
          label="Cho thuê"
          subtitle={suspendedCount > 0 ? `Ngừng SD: ${suspendedCount}` : 'Căn hộ / Kiot cho thuê'}
          value={rentedCount}
          loading={loading}
          active={statusFilter === 'CHO_THUE'}
          onClick={() => handleSelectCardStatus('CHO_THUE')}
          cardClass="bg-[#EBF0F8] border-[#C5D3EB]"
          valueClass="text-[#1E3A6D]"
          iconBg="bg-[#D5E0F2] text-[#1E3A6D]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.65V9.35m0 0a3.001 3.001 0 003.75-.615A2.993 2.993 0 009.75 9.75c.896 0 1.7-.393 2.25-1.016a2.993 2.993 0 002.25 1.016c.896 0 1.7-.393 2.25-1.016a3.001 3.001 0 003.75.614m-16.5 0a3.004 3.004 0 01-.621-4.72L4.318 3.44A1.5 1.5 0 015.378 3h13.243a1.5 1.5 0 011.06.44l1.19 1.189a3 3 0 01-.621 4.72m-13.5 8.65h3.75a.75.75 0 00.75-.75V13.5a.75.75 0 00-.75-.75H6.75a.75.75 0 00-.75.75v3.75c0 .415.336.75.75.75z" />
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
            onClick={() => void loadApartments()}
            className="rounded-full bg-[#BE314F] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#A32641] cursor-pointer"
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
              placeholder="Tìm mã căn, số phòng, tên chủ hộ..."
              className="w-full sm:w-64 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
            />

            <select
              value={tangFilter}
              onChange={(e) => setTangFilter(e.target.value)}
              aria-label="Lọc theo tầng"
              className="rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3 py-2 text-sm text-[#44403C] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            >
              <option value="">Tất cả tầng</option>
              {floors.map((t) => (
                <option key={t} value={String(t)}>
                  Tầng {t}
                </option>
              ))}
            </select>

            <select
              value={loaiFilter}
              onChange={(e) => setLoaiFilter(e.target.value)}
              aria-label="Lọc theo loại căn hộ"
              className="rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3 py-2 text-sm text-[#44403C] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            >
              <option value="">Tất cả loại căn</option>
              {apartmentTypes.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </div>

          <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1 self-start xl:self-auto">
            {(
              [
                { id: 'ALL', label: 'Tất cả', count: totalCount },
                { id: 'DANG_O', label: 'Đang ở', count: occupiedCount },
                { id: 'TRONG', label: 'Trống', count: vacantCount },
                { id: 'CHO_THUE', label: 'Cho thuê', count: rentedCount },
                { id: 'NGUNG_SU_DUNG', label: 'Ngừng SD', count: suspendedCount },
              ] as const
            ).map((pill) => {
              const active = statusFilter === pill.id;
              return (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setStatusFilter(pill.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs cursor-pointer transition-all duration-200 ease-out active:scale-[0.97] ${
                    active
                      ? 'bg-[#0B3B3C] text-white font-semibold shadow-sm'
                      : 'text-[#44403C] hover:text-[#092E2F] hover:bg-[#FCFBF8]/60 font-medium'
                  }`}
                >
                  <span>{pill.label}</span>
                  <span className="font-mono text-[11px] opacity-85">{pill.count}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full divide-y divide-[#E2DACB] text-sm">
            <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
              <tr>
                <th className="px-4 py-3.5">Căn hộ</th>
                <th className="px-3 py-3.5">Tầng / Diện tích</th>
                <th className="px-3 py-3.5">Loại căn hộ</th>
                <th className="px-3 py-3.5">Chủ hộ / Hộ đang ở</th>
                <th className="px-3 py-3.5">Nhân khẩu</th>
                <th className="px-3 py-3.5">Trạng thái</th>
                <th className="px-4 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {loading ? (
                <TableSkeletonRows rows={6} cols={7} />
              ) : filtered.length === 0 ? (
                <tr className="bg-[#FCFBF8]">
                  <td colSpan={7} className="px-6 py-8">
                    <EmptyState
                      title={
                        hasActiveFilter
                          ? 'Không tìm thấy căn hộ phù hợp'
                          : 'Chưa có dữ liệu căn hộ'
                      }
                      description={
                        hasActiveFilter
                          ? 'Thử điều chỉnh từ khóa, tầng, loại căn hoặc trạng thái lọc.'
                          : 'Bắt đầu bằng cách thêm căn hộ đầu tiên vào hệ thống.'
                      }
                      action={
                        hasActiveFilter ? (
                          <button
                            type="button"
                            onClick={resetFilters}
                            className="rounded-full border border-[#D8CFC0] bg-white px-4 py-1.5 text-xs font-semibold text-[#0B3B3C] hover:bg-[#F2EDE4] cursor-pointer"
                          >
                            Xóa bộ lọc
                          </button>
                        ) : undefined
                      }
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((c) => (
                  <tr
                    key={c.maCanHo}
                    className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors"
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="font-bold text-[#092E2F] font-mono">Phòng {c.soCanHo}</div>
                      <div className="font-mono text-xs text-[#78716C]">{c.maCanHo}</div>
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap font-mono text-xs text-[#44403C]">
                      <div>Tầng {c.tang}</div>
                      <div className="text-[#78716C]">{c.dienTich} m²</div>
                    </td>

                    <td className="px-3 py-3 text-xs text-[#44403C]">
                      {c.loaiCanHo || '—'}
                    </td>

                    <td className="px-3 py-3">
                      {c.maHGD ? (
                        <div>
                          <div className="font-semibold text-[#1C1917]">{c.tenChuHo || 'Chưa có chủ hộ'}</div>
                          <div className="font-mono text-xs text-[#78716C]">
                            {c.maHGD}
                            {c.soDienThoaiChuHo ? ` · ${c.soDienThoaiChuHo}` : ''}
                          </div>
                        </div>
                      ) : (
                        <span className="text-xs text-[#A8A29E] italic">Chưa có hộ ở</span>
                      )}
                    </td>

                    <td className="px-3 py-3 font-mono text-xs font-semibold text-[#0B3B3C] whitespace-nowrap">
                      {c.soNhanKhau} người
                    </td>

                    <td className="px-3 py-3 whitespace-nowrap">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          TRANG_THAI_CAN_HO_BADGES[c.trangThai]
                        }`}
                      >
                        {TRANG_THAI_CAN_HO_LABELS[c.trangThai]}
                      </span>
                    </td>

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => setDetailMaCanHo(c.maCanHo)}
                          className="rounded-lg border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#44403C] hover:bg-[#0B3B3C] hover:text-white hover:border-[#0B3B3C] cursor-pointer transition-colors"
                        >
                          Chi tiết
                        </button>

                        {canEdit && (
                          <>
                            <button
                              type="button"
                              onClick={() => setFormModalState({ open: true, editing: c })}
                              className="rounded-lg border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B3B3C] hover:bg-[#F2EDE4] cursor-pointer transition-colors"
                            >
                              Sửa
                            </button>
                            <button
                              type="button"
                              onClick={() => setStatusModalTarget(c)}
                              className="rounded-lg border border-[#F2D69E] bg-[#FDF4E3] px-2.5 py-1.5 text-xs font-medium text-[#8F6820] hover:bg-[#C9A25B] hover:text-[#092E2F] cursor-pointer transition-colors"
                            >
                              Trạng thái
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>

      {formModalState.open && canEdit && (
        <ApartmentFormModal
          editing={formModalState.editing}
          onClose={() => setFormModalState({ open: false, editing: null })}
          onSaved={() => {
            setFormModalState({ open: false, editing: null });
            void loadApartments();
          }}
        />
      )}

      {statusModalTarget && canEdit && (
        <ApartmentStatusModal
          apartment={statusModalTarget}
          onClose={() => setStatusModalTarget(null)}
          onUpdated={() => {
            setStatusModalTarget(null);
            void loadApartments();
          }}
        />
      )}

      {detailMaCanHo && (
        <ApartmentDetailModal maCanHo={detailMaCanHo} onClose={() => setDetailMaCanHo(null)} />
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
  cardClass,
  valueClass,
  iconBg,
  icon,
}: {
  label: string;
  subtitle: string;
  value: ReactNode;
  loading: boolean;
  active: boolean;
  onClick: () => void;
  cardClass: string;
  valueClass: string;
  iconBg: string;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`text-left rounded-2xl border p-4 sm:p-5 flex items-center justify-between gap-3 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.98] ${cardClass} ${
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
          <Skeleton className="mt-2 h-7 w-16" />
        ) : (
          <div className={`mt-1 font-mono text-2xl sm:text-3xl font-bold ${valueClass}`}>
            {value}
          </div>
        )}
        <div className="mt-1 text-[11px] text-[#57534E] truncate">{subtitle}</div>
      </div>
      <div className={`h-11 w-11 rounded-full flex items-center justify-center shrink-0 ${iconBg}`}>
        {icon}
      </div>
    </button>
  );
}
