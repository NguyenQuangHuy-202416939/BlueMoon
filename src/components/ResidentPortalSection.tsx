import { useCallback, useEffect, useState } from 'react';
import { portalService } from '../services';
import type { NoticeDetailResponse } from '../types/fee';
import type {
  PortalBillsResponse,
  PortalHouseholdResponse,
  PortalOverviewResponse,
  PortalPaymentsResponse,
} from '../types/portal';
import {
  HINH_THUC_TT_LABELS,
  LOAI_KHAI_BAO_BADGES,
  LOAI_KHAI_BAO_LABELS,
  TRANG_THAI_CAN_HO_BADGES,
  TRANG_THAI_CAN_HO_LABELS,
  TRANG_THAI_HO_LABELS,
  TRANG_THAI_KHAI_BAO_BADGES,
  TRANG_THAI_KHAI_BAO_LABELS,
  TRANG_THAI_THONG_BAO_BADGES,
  TRANG_THAI_THONG_BAO_LABELS,
} from '../constants/labels';
import type { TrangThaiCanHo } from '../types/resident';
import { getBlobErrorMessage, getErrorMessage } from '../utils/error';
import { formatDate, formatDateTime, formatVnd } from '../utils/format';
import type { NavSection } from './DashboardLayout';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

export type PortalSectionView =
  | 'portal-overview'
  | 'portal-household'
  | 'portal-bills'
  | 'portal-payments';

interface ResidentPortalSectionProps {
  section: PortalSectionView;
  onNavigate: (next: NavSection) => void;
}

function formatPaymentMethod(raw: string | null): string {
  if (!raw) return '—';
  return (HINH_THUC_TT_LABELS as Record<string, string>)[raw] ?? raw;
}

function formatVehicleType(raw: string): string {
  if (raw === 'XE_MAY') return 'Xe máy';
  if (raw === 'O_TO') return 'Ô tô';
  return raw;
}

export function ResidentPortalSection({ section, onNavigate }: ResidentPortalSectionProps) {
  const toast = useToast();

  const [overview, setOverview] = useState<PortalOverviewResponse | null>(null);
  const [household, setHousehold] = useState<PortalHouseholdResponse | null>(null);
  const [bills, setBills] = useState<PortalBillsResponse | null>(null);
  const [payments, setPayments] = useState<PortalPaymentsResponse | null>(null);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedNoticeDetail, setSelectedNoticeDetail] = useState<NoticeDetailResponse | null>(
    null,
  );
  const [loadingNoticeId, setLoadingNoticeId] = useState<string | null>(null);
  const [pdfLoadingKey, setPdfLoadingKey] = useState<string | null>(null);

  const loadSectionData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (section === 'portal-overview') {
        setOverview(await portalService.getOverview());
      } else if (section === 'portal-household') {
        setHousehold(await portalService.getHousehold());
      } else if (section === 'portal-bills') {
        setBills(await portalService.getBills());
      } else if (section === 'portal-payments') {
        setPayments(await portalService.getPayments());
      }
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [section, toast]);

  useEffect(() => {
    void loadSectionData();
  }, [loadSectionData]);

  async function handleOpenBillDetail(maTB: string) {
    if (loadingNoticeId) return;
    setLoadingNoticeId(maTB);
    try {
      const detail = await portalService.getBillDetail(maTB);
      setSelectedNoticeDetail(detail);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoadingNoticeId(null);
    }
  }

  async function handleReceiptPdf(maTT: string, mode: 'open' | 'download') {
    if (pdfLoadingKey) return;
    setPdfLoadingKey(`${mode}:${maTT}`);
    try {
      if (mode === 'open') {
        await portalService.openReceiptPdf(maTT);
      } else {
        await portalService.downloadReceiptPdf(maTT);
        toast.success(`Đã tải phiếu thu PDF (${maTT})`);
      }
    } catch (err) {
      toast.error(await getBlobErrorMessage(err, `Không thể tải phiếu thu PDF (${maTT})`));
    } finally {
      setPdfLoadingKey(null);
    }
  }

  return (
    <div className="space-y-6">
      {error && (
        <div
          role="alert"
          className="rounded-2xl bg-[#FBECEF] border border-[#F1C4CC] px-5 py-3.5 flex flex-wrap items-center justify-between gap-3"
        >
          <p className="text-sm font-medium text-[#BE314F]">{error}</p>
          <button
            type="button"
            onClick={() => void loadSectionData()}
            className="rounded-full bg-[#BE314F] px-3.5 py-1.5 text-xs font-semibold text-white cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* VIEW 1: TỔNG QUAN CĂN HỘ */}
      {section === 'portal-overview' && (
        <div className="space-y-6">
          <section className="rounded-2xl bg-[#092E2F] border border-[#092E2F] p-6 sm:p-7 text-white relative overflow-hidden">
            <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center gap-2.5">
                  <span className="rounded-full border border-[#C9A25B]/50 bg-[#C9A25B]/20 px-3 py-0.5 font-mono text-xs font-semibold text-[#F4DDA9]">
                    Cổng Thông tin Cư dân BlueMoon
                  </span>
                  {overview?.hoGiaDinh.trangThai && (
                    <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-medium text-[#F3EFE6]">
                      {TRANG_THAI_HO_LABELS[overview.hoGiaDinh.trangThai] ??
                        overview.hoGiaDinh.trangThai}
                    </span>
                  )}
                </div>
                <h2 className="text-2xl font-bold tracking-tight">
                  {loading
                    ? 'Đang tải thông tin căn hộ...'
                    : `Phòng ${overview?.canHo.soCanHo ?? '—'} · ${overview?.hoGiaDinh.tenHo ?? ''}`}
                </h2>
                <p className="text-xs sm:text-sm text-[#F3EFE6]/80">
                  {overview?.canHo.maCanHo
                    ? `Mã căn ${overview.canHo.maCanHo} · Tầng ${overview.canHo.tang ?? '—'} · Diện tích ${overview.canHo.dienTich ?? '—'} m² · ${overview.canHo.loaiCanHo ?? ''}`
                    : 'Tra cứu thành viên, phương tiện, hóa đơn phí hàng tháng và phiếu thu điện tử.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onNavigate('portal-bills')}
                  className="rounded-full bg-[#C9A25B] hover:bg-[#D4B06A] px-4 py-2 text-xs sm:text-sm font-bold text-[#092E2F] cursor-pointer transition-colors"
                >
                  Xem hóa đơn &amp; công nợ
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('portal-household')}
                  className="rounded-full bg-white/10 hover:bg-white/20 border border-white/20 px-4 py-2 text-xs sm:text-sm font-medium text-white cursor-pointer transition-colors"
                >
                  Thành viên &amp; Xe
                </button>
              </div>
            </div>
          </section>

          {/* 4 KPI Cards */}
          <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('portal-bills')}
              className={`text-left rounded-2xl border p-5 cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md ${
                (overview?.tongNoHienTai ?? 0) > 0
                  ? 'border-[#F1C4CC] bg-[#FBECEF] text-[#BE314F]'
                  : 'border-[#B3DEC9] bg-[#E6F4EE] text-[#0B5A48]'
              }`}
            >
              <div className="text-xs font-bold text-[#44403C]">Công nợ hiện tại</div>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-32" />
              ) : (
                <div className="mt-1 font-mono text-2xl font-bold truncate">
                  {formatVnd(overview?.tongNoHienTai ?? 0)}
                </div>
              )}
              <div className="mt-2 pt-2 border-t border-current/15 text-[11px] font-medium flex items-center justify-between">
                <span>
                  {(overview?.soKhoanConNo ?? 0) > 0
                    ? `${overview?.soKhoanConNo} khoản · ${overview?.soThongBaoChuaDu} thông báo`
                    : 'Đã hoàn thành nghĩa vụ phí'}
                </span>
                <span>Chi tiết →</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('portal-household')}
              className="text-left rounded-2xl border border-[#C8DAD4] bg-[#EDF2F0] p-5 text-[#092E2F] cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="text-xs font-bold text-[#44403C]">Thành viên &amp; Phương tiện</div>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-24" />
              ) : (
                <div className="mt-1 font-mono text-2xl font-bold">
                  {overview?.soThanhVien ?? 0} người · {overview?.soPhuongTienDangGui ?? 0} xe
                </div>
              )}
              <div className="mt-2 pt-2 border-t border-[#C8DAD4] text-[11px] text-[#57534E] flex items-center justify-between">
                <span>Nhân khẩu &amp; xe đang gửi</span>
                <span className="font-semibold text-[#0B3B3C]">Xem danh sách →</span>
              </div>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('portal-payments')}
              className="text-left rounded-2xl border border-[#C5D3EB] bg-[#EBF0F8] p-5 text-[#1E3A6D] cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="text-xs font-bold text-[#44403C]">Tổng đã thanh toán</div>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-32" />
              ) : (
                <div className="mt-1 font-mono text-2xl font-bold truncate">
                  {formatVnd(overview?.tongDaThanhToan ?? 0)}
                </div>
              )}
              <div className="mt-2 pt-2 border-t border-[#C5D3EB] text-[11px] font-medium flex items-center justify-between">
                <span>Gồm đóng góp: {formatVnd(overview?.tongDongGop ?? 0)}</span>
                <span>Phiếu thu →</span>
              </div>
            </button>

            <div className="rounded-2xl border border-[#F2D69E] bg-[#FDF4E3] p-5 text-[#8F6820]">
              <div className="text-xs font-bold text-[#44403C]">Hạn nộp gần nhất</div>
              {loading ? (
                <Skeleton className="mt-2 h-8 w-28" />
              ) : (
                <div className="mt-1 font-mono text-2xl font-bold">
                  {overview?.hanNopGanNhat ? formatDate(overview.hanNopGanNhat) : 'Không có'}
                </div>
              )}
              <div className="mt-2 pt-2 border-t border-[#F2D69E] text-[11px] font-medium">
                {overview?.hanNopGanNhat
                  ? 'Vui lòng thanh toán tại Văn phòng BQT hoặc chuyển khoản'
                  : 'Tất cả thông báo phí đã thanh toán đủ'}
              </div>
            </div>
          </section>

          {/* Apartment & Household Details + Open Voluntary Campaigns */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <div className="lg:col-span-7 rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] overflow-hidden">
              <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4">
                <h3 className="text-base font-bold text-[#092E2F]">Thông tin Căn hộ &amp; Hộ gia đình</h3>
              </div>
              <div className="p-5">
                {loading || !overview ? (
                  <div className="space-y-3">
                    <Skeleton className="h-5 w-full" />
                    <Skeleton className="h-5 w-4/5" />
                    <Skeleton className="h-5 w-3/4" />
                  </div>
                ) : (
                  <dl className="divide-y divide-[#E5E0D8] text-sm">
                    <InfoPair label="Mã hộ gia đình" value={overview.hoGiaDinh.maHGD} mono />
                    <InfoPair label="Tên hộ" value={overview.hoGiaDinh.tenHo} />
                    <InfoPair
                      label="Căn hộ"
                      value={`Phòng ${overview.canHo.soCanHo ?? '—'} (${overview.canHo.maCanHo ?? '—'}) · Tầng ${overview.canHo.tang ?? '—'}`}
                    />
                    <InfoPair
                      label="Diện tích & Loại căn"
                      value={`${overview.canHo.dienTich ?? '—'} m² · ${overview.canHo.loaiCanHo ?? '—'}`}
                    />
                    <InfoPair
                      label="Chủ hộ đại diện"
                      value={overview.hoGiaDinh.tenChuHo || 'Chưa cập nhật'}
                    />
                    <InfoPair
                      label="Liên hệ chủ hộ"
                      value={
                        [overview.hoGiaDinh.soDienThoaiChuHo, overview.hoGiaDinh.emailChuHo]
                          .filter(Boolean)
                          .join(' · ') || 'Chưa cập nhật'
                      }
                    />
                    <InfoPair
                      label="Ngày lập hộ"
                      value={
                        overview.hoGiaDinh.ngayLapHo
                          ? formatDate(overview.hoGiaDinh.ngayLapHo)
                          : '—'
                      }
                      mono
                    />
                  </dl>
                )}
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] overflow-hidden">
              <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4">
                <h3 className="text-base font-bold text-[#092E2F]">Đợt vận động quỹ đang mở</h3>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Các chương trình đóng góp tự nguyện của chung cư BlueMoon
                </p>
              </div>
              <div className="p-5 space-y-3">
                {loading ? (
                  <Skeleton className="h-20 w-full" />
                ) : (overview?.quyDangMo.length ?? 0) === 0 ? (
                  <EmptyState
                    title="Hiện chưa có đợt vận động mới"
                    description="Khi Ban Quản trị phát động quỹ tự nguyện, thông tin sẽ hiển thị tại đây."
                  />
                ) : (
                  overview!.quyDangMo.map((q) => (
                    <div
                      key={q.maDT}
                      className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3]/70 p-4 space-y-1"
                    >
                      <div className="font-bold text-sm text-[#092E2F]">{q.tenDotThu}</div>
                      <div className="text-xs text-[#57534E]">
                        Đợt {q.kyThu} · Hạn vận động:{' '}
                        <span className="font-mono font-semibold text-[#8F6820]">
                          {formatDate(q.hanNop)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </section>
        </div>
      )}

      {/* VIEW 2: THÀNH VIÊN, PHƯƠNG TIỆN & TẠM TRÚ/TẠM VẮNG */}
      {section === 'portal-household' && (
        <div className="space-y-6">
          <header className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] border-l-4 border-l-[#092E2F] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#092E2F]">
                Thành viên, Phương tiện &amp; Khai báo Cư trú
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                {household
                  ? `Phòng ${household.canHo.soCanHo ?? '—'} · ${household.hoGiaDinh.tenHo} (${household.hoGiaDinh.maHGD})`
                  : 'Danh sách thành viên đang sinh sống và phương tiện đã đăng ký tại căn hộ'}
              </p>
            </div>
            {household?.canHo.trangThai && (
              <span
                className={`inline-flex rounded-full border px-3 py-1 text-xs font-semibold ${
                  TRANG_THAI_CAN_HO_BADGES[household.canHo.trangThai as TrangThaiCanHo] ??
                  'border-[#D8CFC0] bg-[#F2EDE4] text-[#44403C]'
                }`}
              >
                {TRANG_THAI_CAN_HO_LABELS[household.canHo.trangThai as TrangThaiCanHo] ??
                  household.canHo.trangThai}
              </span>
            )}
          </header>

          {/* Thành viên hộ */}
          <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5 flex items-center justify-between">
              <h3 className="text-base font-bold text-[#092E2F]">
                Thành viên trong hộ ({household?.thanhVien.length ?? 0})
              </h3>
              <span className="text-xs text-[#57534E]">
                Liên hệ Quản lý dân cư nếu cần cập nhật nhân khẩu
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-[#E2DACB] text-sm">
                <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                  <tr>
                    <th className="px-4 py-3">Họ và tên</th>
                    <th className="px-3 py-3">Quan hệ</th>
                    <th className="px-3 py-3">Ngày sinh / Giới tính</th>
                    <th className="px-3 py-3">CCCD</th>
                    <th className="px-3 py-3">Liên hệ</th>
                    <th className="px-4 py-3">Ngày vào hộ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {loading ? (
                    <TableSkeletonRows rows={3} cols={6} />
                  ) : (household?.thanhVien.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8">
                        <EmptyState
                          title="Chưa có thành viên đang cư trú"
                          description="Danh sách nhân khẩu hiện tại của hộ đang trống."
                        />
                      </td>
                    </tr>
                  ) : (
                    household!.thanhVien.map((m) => (
                      <tr key={m.maCuDan} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-[#092E2F]">{m.hoTen}</span>
                            {m.laChuHo && (
                              <span className="rounded-full border border-[#C9A25B] bg-[#FDF4E3] px-2 py-0.5 text-[10px] font-bold text-[#8F6820]">
                                Chủ hộ
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-[11px] text-[#78716C]">{m.maCuDan}</div>
                        </td>
                        <td className="px-3 py-3 text-xs font-medium text-[#44403C]">
                          {m.quanHeVoiChuHo || 'Thành viên'}
                        </td>
                        <td className="px-3 py-3 text-xs text-[#44403C] whitespace-nowrap">
                          <span className="font-mono">{formatDate(m.ngaySinh)}</span> · {m.gioiTinh}
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-[#44403C] whitespace-nowrap">
                          {m.soCCCD || '—'}
                        </td>
                        <td className="px-3 py-3 text-xs">
                          <div className="font-mono text-[#1C1917]">{m.soDienThoai || '—'}</div>
                          {m.email && <div className="text-[11px] text-[#78716C]">{m.email}</div>}
                        </td>
                        <td className="px-4 py-3 font-mono text-xs text-[#57534E] whitespace-nowrap">
                          {m.ngayThamGia ? formatDate(m.ngayThamGia) : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Phương tiện của hộ */}
          <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5">
              <h3 className="text-base font-bold text-[#092E2F]">
                Phương tiện đăng ký gửi xe ({household?.phuongTien.length ?? 0})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-[#E2DACB] text-sm">
                <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                  <tr>
                    <th className="px-4 py-3">Biển số xe</th>
                    <th className="px-3 py-3">Loại xe</th>
                    <th className="px-3 py-3">Ngày bắt đầu gửi</th>
                    <th className="px-3 py-3">Ngày kết thúc</th>
                    <th className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {loading ? (
                    <TableSkeletonRows rows={2} cols={5} />
                  ) : (household?.phuongTien.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8">
                        <EmptyState
                          title="Chưa đăng ký phương tiện"
                          description="Các xe máy / ô tô đăng ký gửi tại hầm xe sẽ hiển thị tại đây."
                        />
                      </td>
                    </tr>
                  ) : (
                    household!.phuongTien.map((pt) => (
                      <tr key={pt.maPhuongTien} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                        <td className="px-4 py-3">
                          <div className="font-mono font-bold text-[#092E2F]">{pt.bienSoXe}</div>
                          <div className="font-mono text-[11px] text-[#78716C]">
                            {pt.maPhuongTien}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-xs font-medium text-[#1C1917]">
                          {formatVehicleType(pt.loaiXe)}
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-[#44403C]">
                          {pt.ngayBatDauGui ? formatDate(pt.ngayBatDauGui) : '—'}
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-[#44403C]">
                          {pt.ngayKetThucGui ? formatDate(pt.ngayKetThucGui) : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              pt.trangThai === 'DANG_GUI'
                                ? 'bg-[#E6F4EE] text-[#0B5A48] border-[#B3DEC9]'
                                : 'bg-[#F2EDE4] text-[#57534E] border-[#D8CFC0]'
                            }`}
                          >
                            {pt.trangThai === 'DANG_GUI' ? 'Đang gửi' : 'Đã ngừng gửi'}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Khai báo tạm trú / tạm vắng */}
          <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5">
              <h3 className="text-base font-bold text-[#092E2F]">
                Lịch sử Tạm trú / Tạm vắng ({household?.tamTruTamVang.length ?? 0})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-[#E2DACB] text-sm">
                <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                  <tr>
                    <th className="px-4 py-3">Cư dân</th>
                    <th className="px-3 py-3">Loại khai báo</th>
                    <th className="px-3 py-3">Thời hạn</th>
                    <th className="px-3 py-3">Địa chỉ / Lý do</th>
                    <th className="px-4 py-3">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {loading ? (
                    <TableSkeletonRows rows={2} cols={5} />
                  ) : (household?.tamTruTamVang.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8">
                        <EmptyState
                          title="Chưa có khai báo tạm trú / tạm vắng"
                          description="Khi thành viên khai báo tạm trú hoặc tạm vắng với BQT, bản ghi sẽ xuất hiện tại đây."
                        />
                      </td>
                    </tr>
                  ) : (
                    household!.tamTruTamVang.map((t) => (
                      <tr key={t.maKhaiBao} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                        <td className="px-4 py-3 font-semibold text-[#1C1917]">{t.hoTen}</td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              LOAI_KHAI_BAO_BADGES[t.loaiKhaiBao]
                            }`}
                          >
                            {LOAI_KHAI_BAO_LABELS[t.loaiKhaiBao]}
                          </span>
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-[#44403C] whitespace-nowrap">
                          {formatDate(t.ngayBatDau)} → {formatDate(t.ngayKetThuc)}
                        </td>
                        <td className="px-3 py-3 text-xs text-[#44403C]">
                          <div>{t.diaChiLienQuan || '—'}</div>
                          {t.lyDo && <div className="text-[11px] text-[#78716C]">{t.lyDo}</div>}
                        </td>
                        <td className="px-4 py-3">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              TRANG_THAI_KHAI_BAO_BADGES[t.trangThai]
                            }`}
                          >
                            {TRANG_THAI_KHAI_BAO_LABELS[t.trangThai]}
                          </span>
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

      {/* VIEW 3: HÓA ĐƠN & CÔNG NỢ */}
      {section === 'portal-bills' && (
        <div className="space-y-6">
          <header className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] border-l-4 border-l-[#092E2F] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg sm:text-xl font-bold text-[#092E2F]">
                Hóa đơn Phí hàng tháng &amp; Công nợ
              </h2>
              <p className="text-xs text-[#57534E] mt-0.5">
                Theo dõi chi tiết phí dịch vụ, quản lý, gửi xe và điện/nước/internet theo từng kỳ
              </p>
            </div>
            <div className="rounded-xl border border-[#D8CFC0] bg-[#F2EDE4] px-4 py-2 text-right">
              <div className="text-[11px] font-semibold text-[#57534E]">Tổng công nợ hiện tại</div>
              <div
                className={`font-mono text-lg font-bold ${
                  (bills?.tongNoHienTai ?? 0) > 0 ? 'text-[#BE314F]' : 'text-[#0B5A48]'
                }`}
              >
                {loading ? '...' : formatVnd(bills?.tongNoHienTai ?? 0)}
              </div>
            </div>
          </header>

          {/* Các khoản còn nợ hiện tại */}
          <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5">
              <h3 className="text-base font-bold text-[#092E2F]">
                Chi tiết các khoản còn nợ ({bills?.cacKhoanConNo.length ?? 0})
              </h3>
              <p className="text-xs text-[#57534E] mt-0.5">
                Sắp xếp theo đúng thứ tự gạch nợ (kỳ cũ trước; trong kỳ: dịch vụ → quản lý → gửi xe
                → thu hộ điện/nước/internet)
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-[#E2DACB] text-sm">
                <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                  <tr>
                    <th className="px-4 py-3">Kỳ thu</th>
                    <th className="px-3 py-3">Khoản thu &amp; Diễn giải</th>
                    <th className="px-3 py-3 text-right">Phải thu</th>
                    <th className="px-3 py-3 text-right">Đã nộp</th>
                    <th className="px-4 py-3 text-right">Còn nợ</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {loading ? (
                    <TableSkeletonRows rows={3} cols={5} />
                  ) : (bills?.cacKhoanConNo.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-8">
                        <EmptyState
                          title="Không có khoản phí còn nợ"
                          description="Hộ gia đình đã thanh toán đầy đủ tất cả các khoản phí bắt buộc."
                        />
                      </td>
                    </tr>
                  ) : (
                    bills!.cacKhoanConNo.map((line) => (
                      <tr key={line.maKPT} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                        <td className="px-4 py-3 font-mono text-xs font-bold text-[#092E2F] whitespace-nowrap">
                          {line.kyThu}
                        </td>
                        <td className="px-3 py-3">
                          <div className="font-semibold text-[#1C1917]">{line.tenKhoan}</div>
                          {line.moTa && (
                            <div className="text-xs text-[#78716C]">{line.moTa}</div>
                          )}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap">
                          {formatVnd(line.thanhTien)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs text-[#0B5A48] whitespace-nowrap">
                          {formatVnd(line.daThanhToan)}
                        </td>
                        <td className="px-4 py-3 text-right font-mono text-xs font-bold text-[#BE314F] whitespace-nowrap">
                          {formatVnd(line.conNo)}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Danh sách Thông báo phí hàng tháng */}
          <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5">
              <h3 className="text-base font-bold text-[#092E2F]">
                Thông báo phí theo từng Kỳ ({bills?.thongBaoPhi.length ?? 0})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-[#E2DACB] text-sm">
                <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                  <tr>
                    <th className="px-4 py-3">Kỳ / Mã thông báo</th>
                    <th className="px-3 py-3">Ngày lập · Hạn nộp</th>
                    <th className="px-3 py-3 text-right">Phát sinh kỳ này</th>
                    <th className="px-3 py-3 text-right">Nợ kỳ trước</th>
                    <th className="px-3 py-3 text-right">Tổng thông báo</th>
                    <th className="px-3 py-3">Trạng thái</th>
                    <th className="px-4 py-3 text-right">Chi tiết</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {loading ? (
                    <TableSkeletonRows rows={4} cols={7} />
                  ) : (bills?.thongBaoPhi.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={7} className="px-6 py-8">
                        <EmptyState
                          title="Chưa có thông báo phí nào"
                          description="Các thông báo phí hàng tháng của hộ sẽ xuất hiện tại đây khi Ban Quản trị phát hành."
                        />
                      </td>
                    </tr>
                  ) : (
                    bills!.thongBaoPhi.map((tb) => (
                      <tr key={tb.maTB} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                        <td className="px-4 py-3 whitespace-nowrap">
                          <div className="font-bold text-[#092E2F]">Kỳ {tb.kyThu}</div>
                          <div className="font-mono text-[11px] text-[#78716C]">{tb.maTB}</div>
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-[#44403C] whitespace-nowrap">
                          <div>Lập: {formatDate(tb.ngayLap)}</div>
                          <div className="text-[#8F6820]">Hạn: {formatDate(tb.hanNop)}</div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap">
                          {formatVnd(tb.tienPhatSinhKyNay)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs text-[#78716C] whitespace-nowrap">
                          {formatVnd(tb.noCuTonDong)}
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs font-bold text-[#092E2F] whitespace-nowrap">
                          {formatVnd(tb.tongSoTien)}
                        </td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          <span
                            className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                              TRANG_THAI_THONG_BAO_BADGES[tb.trangThai]
                            }`}
                          >
                            {TRANG_THAI_THONG_BAO_LABELS[tb.trangThai]}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={loadingNoticeId !== null}
                            onClick={() => void handleOpenBillDetail(tb.maTB)}
                            className="rounded-lg border border-[#0B3B3C] bg-white hover:bg-[#0B3B3C] text-[#0B3B3C] hover:text-white px-3 py-1 text-xs font-semibold disabled:opacity-50 cursor-pointer transition-colors"
                          >
                            {loadingNoticeId === tb.maTB ? 'Đang tải...' : 'Xem chi tiết'}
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

      {/* VIEW 4: LỊCH SỬ THANH TOÁN & PHIẾU THU PDF */}
      {section === 'portal-payments' && (
        <div className="space-y-6">
          <header className="rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] border-l-4 border-l-[#092E2F] px-5 py-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#092E2F]">
              Lịch sử Thanh toán &amp; Phiếu thu Điện tử
            </h2>
            <p className="text-xs text-[#57534E] mt-0.5">
              Tra cứu toàn bộ các lần đã nộp tiền, tải hoặc in lại phiếu thu PDF (khổ A5) của hộ gia
              đình
            </p>
          </header>

          <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5">
              <h3 className="text-base font-bold text-[#092E2F]">
                Phiếu thu đã thanh toán ({payments?.thanhToan.length ?? 0})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-[#E2DACB] text-sm">
                <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                  <tr>
                    <th className="px-4 py-3">Đợt thu / Mã phiếu thu</th>
                    <th className="px-3 py-3">Thời gian nộp</th>
                    <th className="px-3 py-3">Hình thức / Thu ngân</th>
                    <th className="px-3 py-3 text-right">Tổng nộp</th>
                    <th className="px-3 py-3 text-right">Nợ sau thu (đợt này)</th>
                    <th className="px-4 py-3 text-right">Phiếu thu PDF</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {loading ? (
                    <TableSkeletonRows rows={4} cols={6} />
                  ) : (payments?.thanhToan.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-8">
                        <EmptyState
                          title="Chưa có lịch sử thanh toán"
                          description="Các phiếu thu sau khi nộp tiền tại Ban Quản trị sẽ được lưu tại đây."
                        />
                      </td>
                    </tr>
                  ) : (
                    payments!.thanhToan.map((pt) => (
                      <tr key={pt.maTT} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                        <td className="px-4 py-3">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-[#092E2F]">{pt.dotThu}</span>
                            {pt.chiTietDotThu && (
                              <span className="inline-flex rounded-full border border-[#F2D69E] bg-[#FDF4E3] px-2 py-0.5 text-[10px] font-medium text-[#8F6820]">
                                {pt.chiTietDotThu}
                              </span>
                            )}
                          </div>
                          <div className="font-mono text-xs text-[#57534E] mt-0.5">{pt.maTT}</div>
                          {pt.ghiChu && (
                            <div className="text-[11px] text-[#78716C] max-w-[260px] truncate">
                              {pt.ghiChu}
                            </div>
                          )}
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-[#44403C] whitespace-nowrap">
                          {formatDateTime(pt.ngayNop)}
                        </td>
                        <td className="px-3 py-3 text-xs">
                          <div className="font-medium text-[#1C1917]">
                            {formatPaymentMethod(pt.hinhThucTT)}
                          </div>
                          <div className="text-[11px] text-[#78716C]">{pt.tenNguoiXacNhan}</div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono whitespace-nowrap">
                          <div className="font-bold text-[#0B5A48]">{formatVnd(pt.soTien)}</div>
                          <div className="text-[10px] text-[#78716C]">
                            Phí: {formatVnd(pt.tongPhi)}
                            {pt.tongDongGop > 0 ? ` · Quỹ: ${formatVnd(pt.tongDongGop)}` : ''}
                          </div>
                        </td>
                        <td className="px-3 py-3 text-right font-mono text-xs whitespace-nowrap">
                          {pt.noConLaiSauThu == null ? (
                            <span className="text-[#78716C]">—</span>
                          ) : (
                            <span
                              className={
                                pt.noConLaiSauThu > 0
                                  ? 'font-semibold text-[#BE314F]'
                                  : 'text-[#0B5A48] font-medium'
                              }
                            >
                              {formatVnd(pt.noConLaiSauThu)}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              disabled={pdfLoadingKey !== null}
                              onClick={() => void handleReceiptPdf(pt.maTT, 'open')}
                              className="rounded-lg border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-2.5 py-1 text-xs font-semibold text-[#092E2F] disabled:opacity-50 cursor-pointer transition-colors"
                            >
                              {pdfLoadingKey === `open:${pt.maTT}` ? 'Đang mở...' : 'Xem / In'}
                            </button>
                            <button
                              type="button"
                              disabled={pdfLoadingKey !== null}
                              onClick={() => void handleReceiptPdf(pt.maTT, 'download')}
                              className="rounded-lg border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-2.5 py-1 text-xs font-medium text-[#44403C] disabled:opacity-50 cursor-pointer transition-colors"
                            >
                              Tải PDF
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

          {/* Lịch sử đóng góp tự nguyện */}
          <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
            <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-3.5">
              <h3 className="text-base font-bold text-[#092E2F]">
                Lịch sử Đóng góp Quỹ tự nguyện ({payments?.dongGop.length ?? 0})
              </h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full divide-y divide-[#E2DACB] text-sm">
                <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                  <tr>
                    <th className="px-4 py-3">Đợt vận động</th>
                    <th className="px-3 py-3">Thời gian</th>
                    <th className="px-3 py-3 text-right">Số tiền góp</th>
                    <th className="px-4 py-3 text-right">Phiếu thu</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5DEC9]">
                  {loading ? (
                    <TableSkeletonRows rows={2} cols={4} />
                  ) : (payments?.dongGop.length ?? 0) === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-6 py-8">
                        <EmptyState
                          title="Chưa có lượt đóng góp tự nguyện"
                          description="Các khoản đóng góp quỹ của hộ gia đình sẽ hiển thị tại đây."
                        />
                      </td>
                    </tr>
                  ) : (
                    payments!.dongGop.map((dg) => (
                      <tr key={dg.maDG} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                        <td className="px-4 py-3">
                          <div className="font-semibold text-[#1C1917]">{dg.tenDotThu}</div>
                          <div className="text-xs text-[#78716C]">{dg.kyThu || dg.maDT}</div>
                        </td>
                        <td className="px-3 py-3 font-mono text-xs text-[#44403C] whitespace-nowrap">
                          {dg.ngayNop ? formatDateTime(dg.ngayNop) : '—'}
                        </td>
                        <td className="px-3 py-3 text-right font-mono font-bold text-[#8F6820] whitespace-nowrap">
                          {formatVnd(dg.soTien)}
                        </td>
                        <td className="px-4 py-3 text-right whitespace-nowrap">
                          <button
                            type="button"
                            disabled={pdfLoadingKey !== null}
                            onClick={() => void handleReceiptPdf(dg.maTT, 'open')}
                            className="rounded-lg border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-2.5 py-1 font-mono text-[11px] font-semibold text-[#092E2F] cursor-pointer"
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

      {/* Modal: Chi tiết Thông báo phí */}
      {selectedNoticeDetail && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedNoticeDetail(null)}
        >
          <div
            className="animate-modal-in w-full max-w-3xl max-h-[90vh] flex flex-col rounded-2xl bg-[#FCFBF8] border border-[#D8CFC0] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="bg-[#092E2F] px-6 py-4 flex items-center justify-between text-white shrink-0">
              <div>
                <h3 className="text-base font-bold">
                  Chi tiết Thông báo phí Kỳ {selectedNoticeDetail.thongBao.kyThu}
                </h3>
                <p className="font-mono text-xs text-[#F4DDA9] mt-0.5">
                  {selectedNoticeDetail.thongBao.maTB} · Phòng{' '}
                  {selectedNoticeDetail.thongBao.soCanHo} · Hạn nộp{' '}
                  {formatDate(selectedNoticeDetail.thongBao.hanNop)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedNoticeDetail(null)}
                className="text-white/80 hover:text-white text-lg cursor-pointer"
              >
                ✕
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-5">
              {(() => {
                const tb = selectedNoticeDetail.thongBao;
                const noCuLucLap = tb.noCuTonDong ?? 0;
                const daNopKyNay = selectedNoticeDetail.daNopKyNay ?? 0;
                const conNoKyNay =
                  selectedNoticeDetail.conNoKyNay ?? Math.max(0, tb.tienPhatSinhKyNay - daNopKyNay);
                const noCuConLaiChoTB =
                  noCuLucLap > 0
                    ? Math.max(
                        0,
                        Math.min(
                          noCuLucLap,
                          selectedNoticeDetail.noCuConLaiHienTai ??
                            Math.max(0, noCuLucLap - (selectedNoticeDetail.daTraNoCuSauLap ?? 0)),
                        ),
                      )
                    : 0;
                const daTraNoCuChoTB = Math.max(0, noCuLucLap - noCuConLaiChoTB);
                const tongDaNop = daNopKyNay + daTraNoCuChoTB;
                const conNo = conNoKyNay + noCuConLaiChoTB;
                return (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="rounded-xl border border-[#B3DEC9] bg-[#E6F4EE] p-3.5">
                        <div className="text-[11px] font-semibold text-[#0B5A48]">Đã nộp</div>
                        <div className="mt-0.5 font-mono text-lg font-bold text-[#0B5A48]">
                          {formatVnd(tongDaNop)}
                        </div>
                        <div className="text-[11px] text-[#44403C] mt-0.5">
                          Trên tổng thông báo{' '}
                          <span className="font-mono font-semibold text-[#092E2F]">
                            {formatVnd(tb.tongSoTien)}
                          </span>
                          {daTraNoCuChoTB > 0
                            ? ` (gồm ${formatVnd(daTraNoCuChoTB)} nợ kỳ trước)`
                            : ''}
                        </div>
                      </div>
                      <div
                        className={`rounded-xl border p-3.5 ${
                          conNo > 0
                            ? 'border-[#F1C4CC] bg-[#FBECEF]'
                            : 'border-[#B3DEC9] bg-[#E6F4EE]'
                        }`}
                      >
                        <div
                          className={`text-[11px] font-semibold ${
                            conNo > 0 ? 'text-[#BE314F]' : 'text-[#0B5A48]'
                          }`}
                        >
                          Còn nợ
                        </div>
                        <div
                          className={`mt-0.5 font-mono text-lg font-bold ${
                            conNo > 0 ? 'text-[#BE314F]' : 'text-[#0B5A48]'
                          }`}
                        >
                          {formatVnd(conNo)}
                        </div>
                        <div className="text-[11px] text-[#44403C] mt-0.5">
                          {conNo === 0
                            ? `Đã thanh toán đủ thông báo kỳ ${tb.kyThu}`
                            : noCuConLaiChoTB > 0 && conNoKyNay > 0
                              ? `Kỳ này ${formatVnd(conNoKyNay)} + nợ kỳ trước ${formatVnd(noCuConLaiChoTB)}`
                              : noCuConLaiChoTB > 0
                                ? `Còn nợ kỳ trước ${formatVnd(noCuConLaiChoTB)}`
                                : `Còn thiếu thuộc kỳ ${tb.kyThu}`}
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-[#D8CFC0] overflow-hidden">
                      <table className="w-full divide-y divide-[#E2DACB] text-xs sm:text-sm">
                        <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                          <tr>
                            <th className="px-3.5 py-2.5">Khoản thu / Diễn giải</th>
                            <th className="px-3 py-2.5 text-right">SL / Đơn giá</th>
                            <th className="px-3 py-2.5 text-right">Thành tiền</th>
                            <th className="px-3.5 py-2.5 text-right">Đã nộp</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#E5DEC9]">
                          {selectedNoticeDetail.cacDong.map((line, idx) => {
                            const isPrior = line.loai === 'NO_KY_TRUOC';
                            const linePaid = isPrior
                              ? (line.daThanhToan ?? daTraNoCuChoTB)
                              : (line.daThanhToan ?? 0);
                            return (
                              <tr
                                key={idx}
                                className={
                                  isPrior
                                    ? 'bg-[#FDF4E3]/70'
                                    : 'odd:bg-[#FCFBF8] even:bg-[#F4EFE6]'
                                }
                              >
                                <td className="px-3.5 py-2.5 font-medium text-[#1C1917]">
                                  {line.moTa}
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono text-xs text-[#57534E] whitespace-nowrap">
                                  {line.soLuong != null && line.donGia != null
                                    ? `${line.soLuong} ${line.donVi ?? ''} × ${formatVnd(line.donGia)}`
                                    : '—'}
                                </td>
                                <td className="px-3 py-2.5 text-right font-mono font-semibold text-[#092E2F] whitespace-nowrap">
                                  {formatVnd(line.thanhTien)}
                                </td>
                                <td className="px-3.5 py-2.5 text-right font-mono text-[#0B5A48] whitespace-nowrap">
                                  {formatVnd(linePaid)}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                        <tfoot className="bg-[#F2EDE4] border-t-2 border-[#D8CFC0] text-xs font-bold text-[#092E2F]">
                          <tr>
                            <td colSpan={2} className="px-3.5 py-2.5 uppercase tracking-wider">
                              Tổng thông báo
                            </td>
                            <td className="px-3 py-2.5 text-right font-mono whitespace-nowrap">
                              {formatVnd(tb.tongSoTien)}
                            </td>
                            <td className="px-3.5 py-2.5 text-right font-mono text-[#0B5A48] whitespace-nowrap">
                              {formatVnd(tongDaNop)}
                            </td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  </>
                );
              })()}

              {(() => {
                const raw = selectedNoticeDetail.lichSuThu ?? [];
                if (raw.length === 0) return null;
                const byMaTT = new Map<
                  string,
                  { maTT: string; ngayNop: string; hinhThucTT: string; soTienGach: number }
                >();
                for (const item of raw) {
                  const existing = byMaTT.get(item.maTT);
                  if (existing) {
                    existing.soTienGach += item.soTienGach ?? 0;
                  } else {
                    byMaTT.set(item.maTT, {
                      maTT: item.maTT,
                      ngayNop: item.ngayNop,
                      hinhThucTT: item.hinhThucTT,
                      soTienGach: item.soTienGach ?? 0,
                    });
                  }
                }
                const grouped = Array.from(byMaTT.values());
                return (
                  <div className="space-y-2">
                    <h4 className="text-xs font-bold uppercase tracking-wider text-[#57534E]">
                      Lịch sử nộp tiền ({grouped.length} lần)
                    </h4>
                    <div className="space-y-1.5">
                      {grouped.map((item, idx) => (
                        <div
                          key={item.maTT}
                          className="rounded-xl border border-[#E2DACB] bg-white px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#092E2F] mr-2">
                              Nộp lần {idx + 1}
                            </span>
                            <span className="font-mono font-bold text-[#092E2F]">{item.maTT}</span>
                            <span className="text-[#78716C] ml-2">
                              {formatDateTime(item.ngayNop)} ·{' '}
                              {formatPaymentMethod(item.hinhThucTT)}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold text-[#0B5A48]">
                              {formatVnd(item.soTienGach)}
                            </span>
                            <button
                              type="button"
                              onClick={() => void handleReceiptPdf(item.maTT, 'open')}
                              className="rounded-md border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-2 py-0.5 text-[11px] font-semibold text-[#092E2F] cursor-pointer"
                            >
                              PDF
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function InfoPair({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="py-2.5 flex items-center justify-between gap-4">
      <dt className="text-[#78716C]">{label}</dt>
      <dd className={`font-medium text-[#1C1917] text-right ${mono ? 'font-mono' : ''}`}>
        {value}
      </dd>
    </div>
  );
}
