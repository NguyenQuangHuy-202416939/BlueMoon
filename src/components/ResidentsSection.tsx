import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { apartmentService, residentService } from '../services';
import type {
  BienDongResponse,
  CanHoResponse,
  NhanKhauResponse,
} from '../types/resident';
import {
  LOAI_BIEN_DONG_BADGES,
  LOAI_BIEN_DONG_LABELS,
  getAvatarToneClass,
} from '../constants/labels';
import { getBlobErrorMessage, getErrorMessage } from '../utils/error';
import {
  MovementFormModal,
  ResidentFormModal,
  ResidentHistoryModal,
} from './modals/ResidentModals';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface ResidentsSectionProps {
  canEdit: boolean;
}

type ActiveTab = 'residents' | 'movements';
type ResidencyFilter = 'ALL' | 'ACTIVE' | 'HEADS' | 'INACTIVE';

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0) return 'CD';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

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

export function ResidentsSection({ canEdit }: ResidentsSectionProps) {
  const toast = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>('residents');
  const [bannerImgError, setBannerImgError] = useState(false);

  const [residents, setResidents] = useState<NhanKhauResponse[]>([]);
  const [apartments, setApartments] = useState<CanHoResponse[]>([]);
  const [movements, setMovements] = useState<BienDongResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [keyword, setKeyword] = useState('');
  const [apartmentFilter, setApartmentFilter] = useState('');
  const [residencyFilter, setResidencyFilter] = useState<ResidencyFilter>('ALL');
  const [movementKeyword, setMovementKeyword] = useState('');

  const [residentFormState, setResidentFormState] = useState<{
    open: boolean;
    editing: NhanKhauResponse | null;
  }>({ open: false, editing: null });
  const [movementModalState, setMovementModalState] = useState<{
    open: boolean;
    resident: NhanKhauResponse | null;
  }>({ open: false, resident: null });
  const [historyTarget, setHistoryTarget] = useState<NhanKhauResponse | null>(null);

  const listSectionRef = useRef<HTMLDivElement>(null);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [resList, aptList, movList] = await Promise.all([
        residentService.search(),
        apartmentService.search(),
        residentService.getMovements(),
      ]);
      setResidents(resList);
      setApartments(aptList);
      setMovements(movList);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  // Bản ghi chuyển đi gần nhất của từng cư dân (movements đã được backend sắp xếp mới nhất trước)
  const latestDepartureByResident = useMemo(() => {
    const map = new Map<string, BienDongResponse>();
    for (const m of movements) {
      if (m.loaiBienDong === 'CHUYEN_DI' && !map.has(m.maCuDan)) {
        map.set(m.maCuDan, m);
      }
    }
    return map;
  }, [movements]);

  const totalCount = residents.length;
  const activeResidingCount = residents.filter((r) => Boolean(r.maCanHo)).length;
  const headsCount = residents.filter((r) => r.laChuHo).length;
  const inactiveCount = totalCount - activeResidingCount;

  const filteredResidents = useMemo(() => {
    const q = keyword.trim().toLowerCase();
    return residents.filter((r) => {
      const dep = latestDepartureByResident.get(r.maCuDan);
      const matchesKeyword =
        !q ||
        r.maCuDan.toLowerCase().includes(q) ||
        r.hoTen.toLowerCase().includes(q) ||
        (r.soCCCD?.toLowerCase().includes(q) ?? false) ||
        (r.soDienThoai?.toLowerCase().includes(q) ?? false) ||
        (r.soCanHo?.toLowerCase().includes(q) ?? false) ||
        (dep?.noiDung.toLowerCase().includes(q) ?? false) ||
        (dep?.diaChiTruoc?.toLowerCase().includes(q) ?? false);
      const matchesApt = !apartmentFilter || r.maCanHo === apartmentFilter;
      const matchesResidency =
        residencyFilter === 'ALL' ||
        (residencyFilter === 'ACTIVE' && Boolean(r.maCanHo)) ||
        (residencyFilter === 'HEADS' && r.laChuHo) ||
        (residencyFilter === 'INACTIVE' && !r.maCanHo);
      return matchesKeyword && matchesApt && matchesResidency;
    });
  }, [residents, keyword, apartmentFilter, residencyFilter, latestDepartureByResident]);

  const filteredMovements = useMemo(() => {
    const q = movementKeyword.trim().toLowerCase();
    return movements.filter((m) => {
      if (!q) return true;
      return (
        m.hoTenCuDan.toLowerCase().includes(q) ||
        m.maCuDan.toLowerCase().includes(q) ||
        m.noiDung.toLowerCase().includes(q) ||
        m.nguoiGhiNhan.toLowerCase().includes(q) ||
        (m.diaChiTruoc?.toLowerCase().includes(q) ?? false) ||
        (m.diaChiSau?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [movements, movementKeyword]);

  async function handleExportExcel() {
    setExporting(true);
    try {
      await residentService.exportExcel({
        keyword,
        maCanHo: apartmentFilter || undefined,
        dangCuTru:
          residencyFilter === 'ACTIVE'
            ? true
            : residencyFilter === 'INACTIVE'
              ? false
              : undefined,
      });
      toast.success('Đã xuất danh sách cư dân ra tệp Excel');
    } catch (err) {
      toast.error(await getBlobErrorMessage(err));
    } finally {
      setExporting(false);
    }
  }

  function handleSelectCardFilter(nextFilter: ResidencyFilter) {
    setActiveTab('residents');
    setResidencyFilter(nextFilter);
    if (nextFilter === 'INACTIVE') {
      setApartmentFilter('');
    }
    listSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  return (
    <div className="space-y-6">
      {/* Banner with Luxury Condominium Courtyard Photo */}
      <section className="rounded-2xl bg-[#092E2F] border border-[#092E2F] p-6 sm:p-7 text-white relative overflow-hidden">
        {!bannerImgError && (
          <img
            src="/images/banner-profile.jpg"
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
                Quản lý Cư dân &amp; Biến động nhân khẩu
              </h2>
              <span className="inline-flex items-center rounded-full border border-[#C9A25B]/50 bg-[#C9A25B]/20 backdrop-blur-sm px-3 py-0.5 font-mono text-xs font-semibold text-[#F4DDA9]">
                {totalCount} nhân khẩu · {movements.length} biến động
              </span>
              {!canEdit && (
                <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 backdrop-blur-sm px-2.5 py-0.5 text-[11px] font-medium text-white/90">
                  Chế độ chỉ xem
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-white/85 max-w-2xl">
              Quản lý hồ sơ nhân khẩu, chủ hộ, và ghi nhận lịch sử chuyển đến, chuyển đi, đổi chủ hộ
              đầy đủ nguyên nhân và không ghi đè dữ liệu cũ.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={loading}
              onClick={() => void loadAll()}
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
              <>
                <button
                  type="button"
                  onClick={() => setMovementModalState({ open: true, resident: null })}
                  className="rounded-full border border-[#C9A25B]/60 bg-[#092E2F]/60 backdrop-blur-md hover:bg-[#C9A25B]/25 px-4 py-2 text-xs sm:text-sm font-semibold text-[#F4DDA9] cursor-pointer transition-colors"
                >
                  Ghi biến động
                </button>
                <button
                  type="button"
                  onClick={() => setResidentFormState({ open: true, editing: null })}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#C9A25B] hover:bg-[#D4B06A] px-4 py-2 text-xs sm:text-sm font-bold text-[#092E2F] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
                >
                  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.4}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 4.5v15m7.5-7.5h-15" />
                  </svg>
                  Thêm cư dân
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      {/* Interactive Filter Stat Cards — Click directly to filter list below */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <InteractiveSummaryCard
          label="Tổng nhân khẩu"
          subtitle="Xem toàn bộ cư dân"
          value={totalCount}
          loading={loading}
          active={activeTab === 'residents' && residencyFilter === 'ALL'}
          onClick={() => handleSelectCardFilter('ALL')}
          tone="bg-[#EDF2F0] border-[#C8DAD4] text-[#092E2F]"
          iconBg="bg-[#DCE7E3] text-[#0B3B3C]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
            </svg>
          }
        />
        <InteractiveSummaryCard
          label="Đang cư trú"
          subtitle="Cư dân hiện ở căn hộ"
          value={activeResidingCount}
          loading={loading}
          active={activeTab === 'residents' && residencyFilter === 'ACTIVE'}
          onClick={() => handleSelectCardFilter('ACTIVE')}
          tone="bg-[#E6F4EE] border-[#B3DEC9] text-[#0B5A48]"
          iconBg="bg-[#CFEAD9] text-[#0B5A48]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25" />
            </svg>
          }
        />
        <InteractiveSummaryCard
          label="Số chủ hộ"
          subtitle="Danh sách đại diện hộ"
          value={headsCount}
          loading={loading}
          active={activeTab === 'residents' && residencyFilter === 'HEADS'}
          onClick={() => handleSelectCardFilter('HEADS')}
          tone="bg-[#FDF4E3] border-[#F2D69E] text-[#8F6820]"
          iconBg="bg-[#F7E4BA] text-[#8F6820]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.48 3.499a.562.562 0 011.04 0l2.125 5.111a.563.563 0 00.475.345l5.518.442c.499.04.701.663.321.988l-4.204 3.602a.563.563 0 00-.182.557l1.285 5.385a.562.562 0 01-.84.61l-4.725-2.885a.563.563 0 00-.586 0L6.982 20.54a.562.562 0 01-.84-.61l1.285-5.386a.562.562 0 00-.182-.557l-4.204-3.602a.563.563 0 01.321-.988l5.518-.442a.563.563 0 00.475-.345L11.48 3.5z" />
            </svg>
          }
        />
        <InteractiveSummaryCard
          label="Đã rời đi / Chưa xếp"
          subtitle="Xem nguyên nhân rời đi"
          value={inactiveCount}
          loading={loading}
          active={activeTab === 'residents' && residencyFilter === 'INACTIVE'}
          onClick={() => handleSelectCardFilter('INACTIVE')}
          tone="bg-[#FBECEF] border-[#F1C4CC] text-[#BE314F]"
          iconBg="bg-[#F5D6DC] text-[#BE314F]"
          icon={
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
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
            onClick={() => void loadAll()}
            className="rounded-full bg-[#BE314F] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Sub-navigation tabs */}
      <div ref={listSectionRef} className="inline-flex items-center gap-1 rounded-full bg-[#F2EDE4] border border-[#D8CFC0] p-1">
        <button
          type="button"
          onClick={() => setActiveTab('residents')}
          className={`rounded-full px-4 py-1.5 text-sm cursor-pointer transition-colors ${
            activeTab === 'residents'
              ? 'bg-[#0B3B3C] text-white font-semibold'
              : 'text-[#44403C] hover:text-[#092E2F] font-medium'
          }`}
        >
          Danh sách cư dân ({filteredResidents.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('movements')}
          className={`rounded-full px-4 py-1.5 text-sm cursor-pointer transition-colors ${
            activeTab === 'movements'
              ? 'bg-[#0B3B3C] text-white font-semibold'
              : 'text-[#44403C] hover:text-[#092E2F] font-medium'
          }`}
        >
          Lịch sử biến động ({movements.length})
        </button>
      </div>

      {activeTab === 'residents' ? (
        <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2.5 flex-1">
              <input
                type="text"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                placeholder="Tìm tên, mã CD, CCCD, SĐT, phòng, nguyên nhân..."
                className="w-full sm:w-80 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
              />

              <select
                value={apartmentFilter}
                onChange={(e) => setApartmentFilter(e.target.value)}
                aria-label="Lọc theo căn hộ"
                className="rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3 py-2 text-sm text-[#44403C] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
              >
                <option value="">Tất cả căn hộ</option>
                {apartments.map((a) => (
                  <option key={a.maCanHo} value={a.maCanHo}>
                    Phòng {a.soCanHo} ({a.maCanHo})
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex flex-wrap items-center gap-1 rounded-full bg-[#E6DFD3] border border-[#D8CFC0] p-1 self-start xl:self-auto">
              {(
                [
                  { id: 'ALL', label: `Tất cả (${totalCount})` },
                  { id: 'ACTIVE', label: `Đang cư trú (${activeResidingCount})` },
                  { id: 'HEADS', label: `Chủ hộ (${headsCount})` },
                  { id: 'INACTIVE', label: `Không cư trú (${inactiveCount})` },
                ] as const
              ).map((pill) => (
                <button
                  key={pill.id}
                  type="button"
                  onClick={() => setResidencyFilter(pill.id)}
                  className={`rounded-full px-3 py-1 text-xs cursor-pointer transition-colors ${
                    residencyFilter === pill.id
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
                  <th className="px-4 py-3.5">Cư dân</th>
                  <th className="px-3 py-3.5">Ngày sinh / Giới tính</th>
                  <th className="px-3 py-3.5">CCCD / Liên hệ</th>
                  <th className="px-3 py-3.5">Tình trạng cư trú &amp; Nguyên nhân</th>
                  <th className="px-4 py-3.5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {loading ? (
                  <TableSkeletonRows rows={6} cols={5} />
                ) : filteredResidents.length === 0 ? (
                  <tr className="bg-[#FCFBF8]">
                    <td colSpan={5} className="px-6 py-8">
                      <EmptyState
                        title="Không tìm thấy cư dân phù hợp"
                        description="Thử đổi từ khóa tìm kiếm hoặc chọn lại thẻ lọc ở phía trên."
                      />
                    </td>
                  </tr>
                ) : (
                  filteredResidents.map((r) => {
                    const departure = !r.maCanHo ? latestDepartureByResident.get(r.maCuDan) : undefined;
                    return (
                      <tr
                        key={r.maCuDan}
                        className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors align-top"
                      >
                        <td className="px-4 py-3.5">
                          <div className="flex items-center gap-3 min-w-[180px]">
                            <div
                              className={`h-9 w-9 rounded-full border flex items-center justify-center text-xs font-bold shrink-0 ${getAvatarToneClass(
                                r.maCuDan,
                              )}`}
                            >
                              {getInitials(r.hoTen)}
                            </div>
                            <div>
                              <div className="font-semibold text-[#1C1917] flex items-center gap-1.5 flex-wrap">
                                <span>{r.hoTen}</span>
                                {r.laChuHo && (
                                  <span className="rounded-full bg-[#FDF4E3] border border-[#F2D69E] px-2 py-0.5 text-[10px] font-semibold text-[#8F6820]">
                                    Chủ hộ
                                  </span>
                                )}
                              </div>
                              <div className="font-mono text-xs text-[#78716C]">{r.maCuDan}</div>
                            </div>
                          </div>
                        </td>

                        <td className="px-3 py-3.5 whitespace-nowrap text-xs text-[#44403C]">
                          <div className="font-mono">{formatDate(r.ngaySinh)}</div>
                          <div className="text-[#78716C]">{r.gioiTinh}</div>
                        </td>

                        <td className="px-3 py-3.5 text-xs text-[#44403C]">
                          <div className="font-mono">{r.soCCCD || 'Chưa có CCCD'}</div>
                          <div className="text-[#78716C] font-mono">
                            {r.soDienThoai || '—'}
                            {r.email ? ` · ${r.email}` : ''}
                          </div>
                        </td>

                        <td className="px-3 py-3.5 min-w-[270px] max-w-[380px]">
                          {r.maCanHo ? (
                            <div className="space-y-1">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex rounded-full bg-[#E6F4EE] border border-[#B3DEC9] px-2.5 py-0.5 font-mono text-xs font-semibold text-[#0B5A48]">
                                  Phòng {r.soCanHo}
                                </span>
                                {r.maHGD && (
                                  <span className="font-mono text-[11px] text-[#78716C]">
                                    {r.maHGD}
                                  </span>
                                )}
                              </div>
                              <div className="text-xs text-[#57534E]">
                                Vai trò: <span className="font-medium text-[#1C1917]">{r.quanHeVoiChuHo || 'Thành viên'}</span> · Vào ở:{' '}
                                <span className="font-mono">{formatDate(r.ngayThamGia)}</span>
                              </div>
                            </div>
                          ) : departure ? (
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="inline-flex rounded-full bg-[#FBECEF] border border-[#F1C4CC] px-2.5 py-0.5 text-xs font-semibold text-[#BE314F]">
                                  Đã chuyển đi
                                </span>
                                <span className="font-mono text-[11px] text-[#57534E]">
                                  Ngày rời: {formatDate(departure.ngayBienDong)}
                                </span>
                              </div>
                              <div className="rounded-lg border border-[#F1C4CC]/80 bg-[#FBECEF]/60 px-2.5 py-2 text-xs space-y-1">
                                <div className="text-[#1C1917] leading-relaxed">
                                  <span className="font-bold text-[#BE314F]">Nguyên nhân: </span>
                                  {departure.noiDung}
                                </div>
                                {departure.diaChiTruoc && (
                                  <div className="text-[#57534E]">
                                    <span className="font-semibold text-[#44403C]">Rời từ: </span>
                                    {departure.diaChiTruoc}
                                  </div>
                                )}
                                {departure.diaChiSau && (
                                  <div className="text-[#57534E]">
                                    <span className="font-semibold text-[#44403C]">Chuyển đến: </span>
                                    {departure.diaChiSau}
                                  </div>
                                )}
                                <div className="text-[11px] text-[#78716C]">
                                  Ghi nhận bởi: <span className="font-medium text-[#0B3B3C]">{departure.nguoiGhiNhan}</span>
                                </div>
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1">
                              <span className="inline-flex rounded-full bg-[#F2EDE4] border border-[#D8CFC0] px-2.5 py-0.5 text-xs font-medium text-[#57534E]">
                                Chưa xếp căn hộ
                              </span>
                              <div className="text-xs text-[#78716C]">
                                Hồ sơ nhân khẩu chưa gắn vào căn hộ nào
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="px-4 py-3.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => setHistoryTarget(r)}
                              className="rounded-lg border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#44403C] hover:bg-[#0B3B3C] hover:text-white cursor-pointer transition-colors"
                            >
                              Chi tiết
                            </button>

                            {canEdit && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setResidentFormState({ open: true, editing: r })}
                                  className="rounded-lg border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs font-medium text-[#0B3B3C] hover:bg-[#F2EDE4] cursor-pointer transition-colors"
                                >
                                  Sửa
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setMovementModalState({ open: true, resident: r })}
                                  className="rounded-lg border border-[#F2D69E] bg-[#FDF4E3] px-2.5 py-1.5 text-xs font-medium text-[#8F6820] hover:bg-[#C9A25B] hover:text-[#092E2F] cursor-pointer transition-colors"
                                >
                                  Biến động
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
      ) : (
        <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
          <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-4 sm:px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <input
              type="text"
              value={movementKeyword}
              onChange={(e) => setMovementKeyword(e.target.value)}
              placeholder="Tìm tên cư dân, nguyên nhân, địa chỉ, cán bộ ghi nhận..."
              className="w-full sm:w-80 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
            />
            <span className="text-xs font-mono text-[#57534E]">
              Hiển thị {filteredMovements.length} / {movements.length} bản ghi
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full divide-y divide-[#E2DACB] text-sm">
              <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                <tr>
                  <th className="px-4 py-3.5">Ngày</th>
                  <th className="px-3 py-3.5">Loại</th>
                  <th className="px-3 py-3.5">Cư dân</th>
                  <th className="px-3 py-3.5">Chi tiết chuyển dịch</th>
                  <th className="px-3 py-3.5">Nguyên nhân / Nội dung</th>
                  <th className="px-4 py-3.5">Người ghi nhận</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5DEC9]">
                {loading ? (
                  <TableSkeletonRows rows={5} cols={6} />
                ) : filteredMovements.length === 0 ? (
                  <tr className="bg-[#FCFBF8]">
                    <td colSpan={6} className="px-6 py-8">
                      <EmptyState
                        title="Chưa có biến động nhân khẩu"
                        description="Các sự kiện chuyển đến, chuyển đi và đổi chủ hộ sẽ hiển thị tại đây."
                      />
                    </td>
                  </tr>
                ) : (
                  filteredMovements.map((m) => (
                    <tr
                      key={m.maBienDong}
                      className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3] transition-colors align-top"
                    >
                      <td className="px-4 py-3.5 font-mono text-xs text-[#44403C] whitespace-nowrap">
                        {formatDate(m.ngayBienDong)}
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <span
                          className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                            LOAI_BIEN_DONG_BADGES[m.loaiBienDong] ??
                            'bg-[#F2EDE4] text-[#44403C] border-[#D8CFC0]'
                          }`}
                        >
                          {LOAI_BIEN_DONG_LABELS[m.loaiBienDong] ?? m.loaiBienDong}
                        </span>
                      </td>
                      <td className="px-3 py-3.5 whitespace-nowrap">
                        <div className="font-semibold text-[#1C1917]">{m.hoTenCuDan}</div>
                        <div className="font-mono text-xs text-[#78716C]">{m.maCuDan}</div>
                      </td>
                      <td className="px-3 py-3.5 text-xs text-[#57534E] max-w-[270px] space-y-1">
                        {m.diaChiTruoc && (
                          <div>
                            <span className="font-semibold text-[#44403C]">Từ: </span>
                            {m.diaChiTruoc}
                          </div>
                        )}
                        {m.diaChiSau && (
                          <div>
                            <span className="font-semibold text-[#44403C]">Đến: </span>
                            {m.diaChiSau}
                          </div>
                        )}
                        {!m.diaChiTruoc && !m.diaChiSau && '—'}
                      </td>
                      <td className="px-3 py-3.5 text-xs text-[#1C1917] max-w-[300px] leading-relaxed">
                        <span className="font-semibold text-[#0B3B3C]">Nguyên nhân: </span>
                        {m.noiDung}
                      </td>
                      <td className="px-4 py-3.5 text-xs font-medium text-[#0B3B3C] whitespace-nowrap">
                        {m.nguoiGhiNhan}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {residentFormState.open && canEdit && (
        <ResidentFormModal
          editing={residentFormState.editing}
          apartments={apartments}
          onClose={() => setResidentFormState({ open: false, editing: null })}
          onSaved={() => {
            setResidentFormState({ open: false, editing: null });
            void loadAll();
          }}
        />
      )}

      {movementModalState.open && canEdit && (
        <MovementFormModal
          residents={residents}
          apartments={apartments}
          initialResident={movementModalState.resident}
          onClose={() => setMovementModalState({ open: false, resident: null })}
          onRecorded={() => {
            setMovementModalState({ open: false, resident: null });
            void loadAll();
          }}
        />
      )}

      {historyTarget && (
        <ResidentHistoryModal resident={historyTarget} onClose={() => setHistoryTarget(null)} />
      )}
    </div>
  );
}

function InteractiveSummaryCard({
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
