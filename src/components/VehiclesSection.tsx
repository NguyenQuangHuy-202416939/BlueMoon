import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { vehicleService } from '../services/vehicleService';
import {
  LOAI_XE_BADGES,
  LOAI_XE_LABELS,
  TRANG_THAI_PT_BADGES,
  TRANG_THAI_PT_LABELS,
  type HoDangOOption,
  type LoaiXe,
  type PhuongTienResponse,
  type TrangThaiPhuongTien,
} from '../types/vehicle';
import { getBlobErrorMessage, getErrorMessage } from '../utils/error';
import { formatDate } from '../utils/format';
import { VehicleFormModal, VehicleStopModal } from './modals/VehicleModals';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface VehiclesSectionProps {
  canEdit: boolean;
}

type TypeFilter = 'ALL' | LoaiXe;
type StatusFilter = 'ALL' | TrangThaiPhuongTien;

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function normalizePlate(value: string): string {
  return value.replace(/[\s.\-_]/g, '').toUpperCase();
}

export function VehiclesSection({ canEdit }: VehiclesSectionProps) {
  const toast = useToast();
  const [vehicles, setVehicles] = useState<PhuongTienResponse[]>([]);
  const [households, setHouseholds] = useState<HoDangOOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bannerImgError, setBannerImgError] = useState(false);

  const [keyword, setKeyword] = useState('');
  const [householdFilter, setHouseholdFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('ALL');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const [formState, setFormState] = useState<{
    open: boolean;
    editing: PhuongTienResponse | null;
  }>({ open: false, editing: null });
  const [stopTarget, setStopTarget] = useState<PhuongTienResponse | null>(null);

  const tableSectionRef = useRef<HTMLDivElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [vehicleList, householdList] = await Promise.all([
        vehicleService.search(),
        vehicleService.listActiveHouseholds(),
      ]);
      setVehicles(vehicleList);
      setHouseholds(householdList);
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

  const activeParkingCount = useMemo(
    () => vehicles.filter((v) => v.trangThai === 'DANG_GUI').length,
    [vehicles],
  );
  const activeMotorbikeCount = useMemo(
    () => vehicles.filter((v) => v.trangThai === 'DANG_GUI' && v.loaiXe === 'XE_MAY').length,
    [vehicles],
  );
  const activeCarCount = useMemo(
    () => vehicles.filter((v) => v.trangThai === 'DANG_GUI' && v.loaiXe === 'O_TO').length,
    [vehicles],
  );
  const stoppedCount = useMemo(
    () => vehicles.filter((v) => v.trangThai === 'NGUNG_GUI').length,
    [vehicles],
  );

  const householdFilterOptions = useMemo(() => {
    const map = new Map<string, string>();
    for (const h of households) {
      const owner = h.tenChuHo ?? h.tenHo ?? h.maHGD;
      map.set(h.maHGD, `Phòng ${h.soCanHo} · ${owner} (${h.maHGD})`);
    }
    for (const v of vehicles) {
      if (!map.has(v.maHGD)) {
        const room = v.soCanHo ? `Phòng ${v.soCanHo}` : v.maHGD;
        const owner = v.tenChuHo ?? v.tenHo ?? v.maHGD;
        map.set(v.maHGD, `${room} · ${owner} (${v.maHGD})`);
      }
    }
    return Array.from(map.entries()).map(([maHGD, label]) => ({ maHGD, label }));
  }, [households, vehicles]);

  const filtered = useMemo(() => {
    const qText = normalizeText(keyword);
    const qPlate = normalizePlate(keyword);
    return vehicles.filter((v) => {
      const matchesHousehold = !householdFilter || v.maHGD === householdFilter;
      const matchesType = typeFilter === 'ALL' || v.loaiXe === typeFilter;
      const matchesStatus = statusFilter === 'ALL' || v.trangThai === statusFilter;
      if (!matchesHousehold || !matchesType || !matchesStatus) {
        return false;
      }
      if (!qText) {
        return true;
      }
      if (qPlate && normalizePlate(v.bienSoXe).includes(qPlate)) {
        return true;
      }
      const haystack = normalizeText(
        `${v.bienSoXe} ${v.maPhuongTien} ${v.maHGD} ${v.maCanHo ?? ''} ${v.soCanHo ?? ''} ${v.tenHo ?? ''} ${v.tenChuHo ?? ''} ${v.soDienThoaiChuHo ?? ''}`,
      );
      return haystack.includes(qText);
    });
  }, [vehicles, keyword, householdFilter, typeFilter, statusFilter]);

  const hasActiveFilter =
    keyword.trim() !== '' ||
    householdFilter !== '' ||
    typeFilter !== 'ALL' ||
    statusFilter !== 'ALL';

  function resetFilters() {
    setKeyword('');
    setHouseholdFilter('');
    setTypeFilter('ALL');
    setStatusFilter('ALL');
  }

  function applyCardFilter(nextType: TypeFilter, nextStatus: StatusFilter) {
    setTypeFilter(nextType);
    setStatusFilter(nextStatus);
    tableSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  async function handleExportExcel() {
    if (exporting) return;
    setExporting(true);
    try {
      await vehicleService.exportExcel({
        keyword: keyword.trim() || undefined,
        maHGD: householdFilter || undefined,
        loaiXe: typeFilter === 'ALL' ? undefined : typeFilter,
        trangThai: statusFilter === 'ALL' ? undefined : statusFilter,
      });
      toast.success('Đã xuất danh sách phương tiện ra tệp Excel');
    } catch (err) {
      toast.error(await getBlobErrorMessage(err));
    } finally {
      setExporting(false);
    }
  }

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
              'linear-gradient(90deg, #092E2F 32%, rgba(9, 46, 47, 0.93) 45%, rgba(9, 46, 47, 0.35) 68%, rgba(9, 46, 47, 0.08) 100%)',
          }}
        />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-sm">
                Quản lý Phương tiện Gửi xe
              </h2>
              <span className="inline-flex items-center rounded-full border border-[#C9A25B]/50 bg-[#C9A25B]/20 backdrop-blur-sm px-3 py-0.5 font-mono text-xs font-semibold text-[#F4DDA9]">
                {filtered.length} / {vehicles.length} phương tiện
              </span>
              {!canEdit && (
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                  Chế độ chỉ xem
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
              Đăng ký, chỉnh sửa và ghi nhận ngừng gửi xe máy/ô tô cho từng hộ gia đình, tra cứu
              biển số không dấu và xuất báo cáo Excel.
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
                onClick={() => setFormState({ open: true, editing: null })}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A25B] hover:bg-[#D4B06A] px-4 py-2 text-xs sm:text-sm font-bold text-[#092E2F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
              >
                <svg
                  className="h-4 w-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2.4}
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                </svg>
                Đăng ký xe
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Stat Cards */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <InteractiveStatCard
          label="Đang gửi tại tòa nhà"
          subtitle="Tổng phương tiện hiệu lực"
          value={activeParkingCount}
          loading={loading}
          active={typeFilter === 'ALL' && statusFilter === 'DANG_GUI'}
          onClick={() => applyCardFilter('ALL', 'DANG_GUI')}
          tone="bg-[#E6F4EE] border-[#B3DEC9] text-[#0B5A48]"
          iconBg="bg-[#CFEAD9] text-[#0B5A48]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          }
        />
        <InteractiveStatCard
          label="Xe máy đang gửi"
          subtitle="Hầm xe hai bánh"
          value={activeMotorbikeCount}
          loading={loading}
          active={typeFilter === 'XE_MAY' && statusFilter === 'DANG_GUI'}
          onClick={() => applyCardFilter('XE_MAY', 'DANG_GUI')}
          tone="bg-[#EBF0F8] border-[#C5D3EB] text-[#1E3A6D]"
          iconBg="bg-[#D5E0F2] text-[#1E3A6D]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12" />
            </svg>
          }
        />
        <InteractiveStatCard
          label="Ô tô đang gửi"
          subtitle="Bãi đỗ ô tô cư dân"
          value={activeCarCount}
          loading={loading}
          active={typeFilter === 'O_TO' && statusFilter === 'DANG_GUI'}
          onClick={() => applyCardFilter('O_TO', 'DANG_GUI')}
          tone="bg-[#FDF4E3] border-[#F2D69E] text-[#8F6820]"
          iconBg="bg-[#F8E7BD] text-[#8F6820]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l1.5-5.25A2.25 2.25 0 017.413 6.75h9.174a2.25 2.25 0 012.163 1.5l1.5 5.25m-16.5 0h16.5m-16.5 0v4.125c0 .621.504 1.125 1.125 1.125h1.5c.621 0 1.125-.504 1.125-1.125V16.5h9v1.125c0 .621.504 1.125 1.125 1.125h1.5c.621 0 1.125-.504 1.125-1.125V13.5" />
            </svg>
          }
        />
        <InteractiveStatCard
          label="Đã ngừng gửi"
          subtitle="Lịch sử phương tiện cũ"
          value={stoppedCount}
          loading={loading}
          active={typeFilter === 'ALL' && statusFilter === 'NGUNG_GUI'}
          onClick={() => applyCardFilter('ALL', 'NGUNG_GUI')}
          tone="bg-[#EDF2F0] border-[#C8DAD4] text-[#092E2F]"
          iconBg="bg-[#DCE7E3] text-[#0B3B3C]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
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
              placeholder="Tìm biển số, phòng, chủ hộ (không dấu), SĐT..."
              className="w-full sm:w-72 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            />

            <select
              value={householdFilter}
              onChange={(e) => setHouseholdFilter(e.target.value)}
              aria-label="Lọc theo hộ gia đình"
              className="max-w-full sm:max-w-64 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3 py-2 text-sm text-[#44403C] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            >
              <option value="">Tất cả hộ gia đình</option>
              {householdFilterOptions.map((opt) => (
                <option key={opt.maHGD} value={opt.maHGD}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
              aria-label="Lọc loại xe"
              className="rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3 py-2 text-sm text-[#44403C] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            >
              <option value="ALL">Tất cả loại xe</option>
              <option value="XE_MAY">Xe máy</option>
              <option value="O_TO">Ô tô</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as StatusFilter)}
              aria-label="Lọc trạng thái gửi xe"
              className="rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3 py-2 text-sm text-[#44403C] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="DANG_GUI">Đang gửi</option>
              <option value="NGUNG_GUI">Ngừng gửi</option>
            </select>

            {hasActiveFilter && (
              <button
                type="button"
                onClick={resetFilters}
                className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#E6DFD3] px-3 py-2 text-xs font-semibold text-[#57534E] cursor-pointer transition-colors"
              >
                Xóa bộ lọc
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-[#E6DFD3] text-sm">
            <thead className="bg-[#F7F4EC] text-left text-[11px] font-bold uppercase tracking-wider text-[#57534E]">
              <tr>
                <th className="px-4 py-3.5">Biển số &amp; Mã xe</th>
                <th className="px-4 py-3.5">Loại xe</th>
                <th className="px-4 py-3.5">Căn hộ &amp; Hộ gia đình</th>
                <th className="px-4 py-3.5">Thời gian gửi</th>
                <th className="px-4 py-3.5">Trạng thái</th>
                {canEdit && <th className="px-4 py-3.5 text-right">Thao tác</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#EFEAE0] bg-[#FCFBF8]">
              {loading ? (
                <TableSkeletonRows rows={5} cols={canEdit ? 6 : 5} />
              ) : filtered.length === 0 ? (
                <tr>
                  <td colSpan={canEdit ? 6 : 5}>
                    <EmptyState
                      title={
                        hasActiveFilter
                          ? 'Không tìm thấy phương tiện phù hợp'
                          : 'Chưa có phương tiện nào được đăng ký'
                      }
                      description={
                        hasActiveFilter
                          ? 'Hãy thử điều chỉnh từ khóa biển số, hộ gia đình hoặc xóa bộ lọc hiện tại.'
                          : 'Nhấn "Đăng ký xe" để thêm xe máy hoặc ô tô cho hộ gia đình đang cư trú.'
                      }
                    />
                  </td>
                </tr>
              ) : (
                filtered.map((v) => {
                  const isActive = v.trangThai === 'DANG_GUI';
                  return (
                    <tr
                      key={v.maPhuongTien}
                      className="hover:bg-[#F5F1E7]/75 transition-colors"
                    >
                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="inline-flex items-center rounded-lg border-2 border-[#092E2F]/80 bg-white px-2.5 py-1 font-mono text-xs sm:text-sm font-bold tracking-wider text-[#092E2F] shadow-2xs">
                          {v.bienSoXe}
                        </div>
                        <div className="font-mono text-[11px] text-[#78716C] mt-1">
                          Mã: {v.maPhuongTien}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            LOAI_XE_BADGES[v.loaiXe] ?? 'bg-[#F2EDE4] text-[#57534E] border-[#D8CFC0]'
                          }`}
                        >
                          {LOAI_XE_LABELS[v.loaiXe] ?? v.loaiXe}
                        </span>
                      </td>

                      <td className="px-4 py-3.5">
                        <div className="font-semibold text-[#1C1917]">
                          {v.soCanHo ? `Phòng ${v.soCanHo}` : v.maCanHo ?? '—'}
                          {v.tang !== null ? (
                            <span className="text-xs font-normal text-[#78716C]">
                              {' '}
                              · Tầng {v.tang}
                            </span>
                          ) : null}
                          <span className="ml-1.5 font-mono text-[11px] font-medium text-[#57534E]">
                            ({v.maHGD})
                          </span>
                        </div>
                        <div className="text-xs text-[#57534E] mt-0.5">
                          {v.tenChuHo ?? v.tenHo ?? 'Chưa có thông tin chủ hộ'}
                          {v.soDienThoaiChuHo ? (
                            <span className="font-mono text-[#78716C]"> · {v.soDienThoaiChuHo}</span>
                          ) : null}
                        </div>
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap text-xs text-[#44403C]">
                        <div>
                          Bắt đầu:{' '}
                          <span className="font-mono font-semibold text-[#1C1917]">
                            {formatDate(v.ngayBatDauGui)}
                          </span>
                        </div>
                        {v.ngayKetThucGui ? (
                          <div className="text-[#BE314F] mt-0.5">
                            Kết thúc:{' '}
                            <span className="font-mono font-semibold">
                              {formatDate(v.ngayKetThucGui)}
                            </span>
                          </div>
                        ) : (
                          <div className="text-[11px] text-[#78716C] mt-0.5">
                            ĐK: <span className="font-mono">{formatDate(v.ngayDangKy)}</span>
                          </div>
                        )}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                            TRANG_THAI_PT_BADGES[v.trangThai] ??
                            'bg-[#F2EDE4] text-[#57534E] border-[#D8CFC0]'
                          }`}
                        >
                          {TRANG_THAI_PT_LABELS[v.trangThai] ?? v.trangThai}
                        </span>
                      </td>

                      {canEdit && (
                        <td className="px-4 py-3.5 whitespace-nowrap text-right">
                          {isActive ? (
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setFormState({ open: true, editing: v })}
                                className="rounded-lg border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-2.5 py-1 text-xs font-semibold text-[#092E2F] cursor-pointer transition-colors"
                              >
                                Sửa
                              </button>
                              <button
                                type="button"
                                onClick={() => setStopTarget(v)}
                                className="rounded-lg border border-[#F1C4CC] bg-[#FBECEF] hover:bg-[#F7D7DE] px-2.5 py-1 text-xs font-semibold text-[#BE314F] cursor-pointer transition-colors"
                              >
                                Ngừng gửi
                              </button>
                            </div>
                          ) : (
                            <span className="text-xs italic text-[#8C8478]">Đã ngừng gửi</span>
                          )}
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

      {formState.open && canEdit && (
        <VehicleFormModal
          editing={formState.editing}
          households={households}
          onClose={() => setFormState({ open: false, editing: null })}
          onSaved={() => {
            setFormState({ open: false, editing: null });
            void loadData();
          }}
        />
      )}

      {stopTarget && canEdit && (
        <VehicleStopModal
          vehicle={stopTarget}
          onClose={() => setStopTarget(null)}
          onStopped={() => {
            setStopTarget(null);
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
      className={`text-left rounded-2xl border p-4 sm:p-5 transition-all cursor-pointer ${tone} ${
        active
          ? 'ring-2 ring-[#092E2F] shadow-sm -translate-y-0.5'
          : 'hover:-translate-y-0.5 hover:shadow-sm'
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <div className="text-xs font-bold uppercase tracking-wider opacity-85">{label}</div>
          {loading ? (
            <Skeleton className="h-8 w-16 mt-2" />
          ) : (
            <div className="font-mono text-2xl sm:text-3xl font-bold mt-1.5">{value}</div>
          )}
          <div className="text-[11px] opacity-75 mt-1">{subtitle}</div>
        </div>
        <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${iconBg}`}>
          {icon}
        </div>
      </div>
    </button>
  );
}
