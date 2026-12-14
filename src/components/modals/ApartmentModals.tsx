import { useEffect, useState, type FormEvent } from 'react';
import { apartmentService } from '../../services';
import type {
  CanHoDetailResponse,
  CanHoRequest,
  CanHoResponse,
  TrangThaiCanHo,
} from '../../types/resident';
import {
  LOAI_CAN_HO_OPTIONS,
  TRANG_THAI_CAN_HO_BADGES,
  TRANG_THAI_CAN_HO_LABELS,
} from '../../constants/labels';
import { getErrorMessage } from '../../utils/error';
import { Skeleton } from '../ui/Skeleton';
import { useToast } from '../ui/ToastProvider';

const ALL_STATUSES: TrangThaiCanHo[] = ['DANG_O', 'TRONG', 'CHO_THUE', 'NGUNG_SU_DUNG'];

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

export function ApartmentFormModal({
  editing,
  onClose,
  onSaved,
}: {
  editing: CanHoResponse | null;
  onClose: () => void;
  onSaved: (saved: CanHoResponse) => void;
}) {
  const toast = useToast();
  const isEdit = editing !== null;

  const [maCanHo, setMaCanHo] = useState(editing?.maCanHo ?? '');
  const [soCanHo, setSoCanHo] = useState(editing?.soCanHo ?? '');
  const [tang, setTang] = useState(editing ? String(editing.tang) : '');
  const [dienTich, setDienTich] = useState(editing ? String(editing.dienTich) : '');
  const [loaiCanHo, setLoaiCanHo] = useState(editing?.loaiCanHo ?? LOAI_CAN_HO_OPTIONS[0]);
  const [trangThai, setTrangThai] = useState<TrangThaiCanHo>(editing?.trangThai ?? 'TRONG');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsedTang = Number.parseInt(tang, 10);
    const parsedDienTich = Number.parseFloat(dienTich);
    if (!Number.isInteger(parsedTang) || parsedTang < 1) {
      setError('Tầng phải là số nguyên lớn hơn hoặc bằng 1');
      return;
    }
    if (Number.isNaN(parsedDienTich) || parsedDienTich < 1) {
      setError('Diện tích phải lớn hơn hoặc bằng 1.0 m²');
      return;
    }

    const payload: CanHoRequest = {
      maCanHo: maCanHo.trim().toUpperCase(),
      soCanHo: soCanHo.trim(),
      tang: parsedTang,
      dienTich: parsedDienTich,
      loaiCanHo: loaiCanHo.trim(),
      trangThai,
    };

    setSubmitting(true);
    try {
      const saved = isEdit
        ? await apartmentService.update(editing.maCanHo, payload)
        : await apartmentService.create(payload);
      toast.success(
        isEdit
          ? `Đã cập nhật căn hộ ${saved.soCanHo} (${saved.maCanHo})`
          : `Đã thêm căn hộ ${saved.soCanHo} (${saved.maCanHo})`,
      );
      onSaved(saved);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-lg rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4]">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">
              {isEdit ? `Cập nhật căn hộ ${editing.soCanHo}` : 'Thêm căn hộ mới'}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {isEdit
                ? 'Chỉnh sửa thông tin số căn, diện tích, loại hình và trạng thái'
                : 'Số căn hộ phải là duy nhất trong toàn tòa nhà'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="h-8 w-8 rounded-lg text-[#57534E] hover:bg-[#E6DFD3] hover:text-[#092E2F] flex items-center justify-center cursor-pointer transition-all duration-200 ease-out active:scale-[0.97]"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-3.5 py-2.5 text-sm text-[#BE314F]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Mã căn hộ *
              </label>
              <input
                type="text"
                required
                maxLength={20}
                disabled={isEdit}
                value={maCanHo}
                onChange={(e) => setMaCanHo(e.target.value)}
                placeholder="VD: CH0101"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] placeholder:text-[#A8A29E] disabled:bg-[#F2EDE4] disabled:text-[#78716C] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Số căn hộ *
              </label>
              <input
                type="text"
                required
                maxLength={10}
                value={soCanHo}
                onChange={(e) => setSoCanHo(e.target.value)}
                placeholder="VD: 101"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Tầng *</label>
              <input
                type="number"
                required
                min={1}
                step={1}
                value={tang}
                onChange={(e) => setTang(e.target.value)}
                placeholder="VD: 10"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Diện tích (m²) *
              </label>
              <input
                type="number"
                required
                min={1}
                step="0.01"
                value={dienTich}
                onChange={(e) => setDienTich(e.target.value)}
                placeholder="VD: 85.5"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] placeholder:text-[#A8A29E] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Loại căn hộ *
              </label>
              <select
                value={loaiCanHo}
                onChange={(e) => setLoaiCanHo(e.target.value)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              >
                {LOAI_CAN_HO_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
                {!LOAI_CAN_HO_OPTIONS.includes(
                  loaiCanHo as (typeof LOAI_CAN_HO_OPTIONS)[number],
                ) &&
                  loaiCanHo && <option value={loaiCanHo}>{loaiCanHo}</option>}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Trạng thái
              </label>
              <select
                value={trangThai}
                onChange={(e) => setTrangThai(e.target.value as TrangThaiCanHo)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              >
                {ALL_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {TRANG_THAI_CAN_HO_LABELS[st]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#0B3B3C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#124E4F] disabled:opacity-60 cursor-pointer transition-all duration-200 ease-out hover:-translate-y-0.5 hover:shadow-md active:scale-[0.97]"
            >
              {submitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm căn hộ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ApartmentStatusModal({
  apartment,
  onClose,
  onUpdated,
}: {
  apartment: CanHoResponse;
  onClose: () => void;
  onUpdated: (updated: CanHoResponse) => void;
}) {
  const toast = useToast();
  const [newStatus, setNewStatus] = useState<TrangThaiCanHo>(apartment.trangThai);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const updated = await apartmentService.changeStatus(apartment.maCanHo, {
        trangThai: newStatus,
      });
      toast.success(
        `Đã chuyển căn hộ ${apartment.soCanHo} sang trạng thái ${TRANG_THAI_CAN_HO_LABELS[newStatus]}`,
      );
      onUpdated(updated);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-md rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4]">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">
              Đổi trạng thái căn hộ {apartment.soCanHo}
            </h3>
            <p className="text-xs font-mono text-[#57534E] mt-0.5">{apartment.maCanHo}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="h-8 w-8 rounded-lg text-[#57534E] hover:bg-[#E6DFD3] hover:text-[#092E2F] flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-3.5 py-2.5 text-sm text-[#BE314F]">
              {error}
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
              Trạng thái mới
            </label>
            <select
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value as TrangThaiCanHo)}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
            >
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {TRANG_THAI_CAN_HO_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          {newStatus === 'NGUNG_SU_DUNG' && (
            <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3] px-3.5 py-2.5 text-xs text-[#8F6820] leading-relaxed">
              <strong>Lưu ý nghiệp vụ:</strong> Hệ thống chỉ cho phép chuyển sang{' '}
              <em>Ngừng sử dụng</em> khi căn hộ không còn hộ gia đình đang ở và đã thanh toán đủ mọi
              thông báo phí.
            </div>
          )}

          <div className="pt-1 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#0B3B3C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#124E4F] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Đang cập nhật...' : 'Xác nhận đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ApartmentDetailModal({
  maCanHo,
  onClose,
}: {
  maCanHo: string;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<CanHoDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    apartmentService
      .getDetail(maCanHo)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        if (active) setError(getErrorMessage(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [maCanHo]);

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4] shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">
              Chi tiết căn hộ {detail ? `Phòng ${detail.soCanHo}` : maCanHo}
            </h3>
            <p className="text-xs font-mono text-[#57534E] mt-0.5">{maCanHo}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="h-8 w-8 rounded-lg text-[#57534E] hover:bg-[#E6DFD3] hover:text-[#092E2F] flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <div className="p-6 overflow-y-auto space-y-5">
          {loading ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-32 w-full rounded-xl" />
            </div>
          ) : error ? (
            <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-4 py-3 text-sm text-[#BE314F]">
              {error}
            </div>
          ) : detail ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <InfoChip label="Số căn hộ" value={`Phòng ${detail.soCanHo}`} mono />
                <InfoChip label="Tầng" value={`Tầng ${detail.tang}`} mono />
                <InfoChip label="Diện tích" value={`${detail.dienTich} m²`} mono />
                <div className="rounded-xl bg-[#F2EDE4]/70 border border-[#E2DACB] p-3">
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
                    Trạng thái
                  </div>
                  <div className="mt-1">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                        TRANG_THAI_CAN_HO_BADGES[detail.trangThai]
                      }`}
                    >
                      {TRANG_THAI_CAN_HO_LABELS[detail.trangThai]}
                    </span>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-[#D8CFC0] bg-white p-4 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs font-semibold uppercase tracking-wider text-[#78716C]">
                    Hộ gia đình đang cư trú
                  </div>
                  {detail.loaiCanHo && (
                    <span className="text-xs text-[#57534E]">Loại: {detail.loaiCanHo}</span>
                  )}
                </div>
                {detail.maHGD ? (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    <div className="font-semibold text-[#092E2F]">{detail.tenHo}</div>
                    <span className="font-mono text-xs rounded-full bg-[#EDF2F0] border border-[#C8DAD4] px-2.5 py-0.5 text-[#0B3B3C]">
                      {detail.maHGD}
                    </span>
                  </div>
                ) : (
                  <p className="text-sm text-[#78716C] italic">
                    Hiện chưa có hộ gia đình nào đăng ký sinh sống tại căn hộ này.
                  </p>
                )}
              </div>

              <div className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-bold text-[#092E2F]">
                    Danh sách nhân khẩu ({detail.thanhVien.length})
                  </h4>
                </div>
                {detail.thanhVien.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D8CFC0] bg-[#F2EDE4]/40 px-4 py-6 text-center text-sm text-[#78716C]">
                    Chưa có thành viên nào cư trú trong căn hộ.
                  </div>
                ) : (
                  <div className="overflow-x-auto rounded-xl border border-[#D8CFC0]">
                    <table className="w-full text-sm divide-y divide-[#E2DACB]">
                      <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                        <tr>
                          <th className="px-3.5 py-2.5">Họ và tên</th>
                          <th className="px-3 py-2.5">Quan hệ</th>
                          <th className="px-3 py-2.5">CCCD / SĐT</th>
                          <th className="px-3.5 py-2.5">Ngày vào</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DEC9]">
                        {detail.thanhVien.map((tv) => (
                          <tr key={tv.maCuDan} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                            <td className="px-3.5 py-2.5">
                              <div className="font-semibold text-[#1C1917] flex items-center gap-1.5">
                                <span>{tv.hoTen}</span>
                                {tv.laChuHo && (
                                  <span className="rounded-full bg-[#FDF4E3] border border-[#F2D69E] px-2 py-0.5 text-[10px] font-semibold text-[#8F6820]">
                                    Chủ hộ
                                  </span>
                                )}
                              </div>
                              <div className="font-mono text-[11px] text-[#78716C]">
                                {tv.maCuDan} · {tv.gioiTinh} · {formatDate(tv.ngaySinh)}
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-xs text-[#44403C]">
                              {tv.quanHeVoiChuHo || '—'}
                            </td>
                            <td className="px-3 py-2.5 font-mono text-xs text-[#44403C]">
                              <div>{tv.soCCCD || '—'}</div>
                              <div className="text-[#78716C]">{tv.soDienThoai || ''}</div>
                            </td>
                            <td className="px-3.5 py-2.5 font-mono text-xs text-[#57534E]">
                              {formatDate(tv.ngayThamGia)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>

        <div className="px-6 py-3.5 border-t border-[#D8CFC0] bg-[#F2EDE4]/60 flex justify-end shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[#0B3B3C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#124E4F] cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

function InfoChip({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="rounded-xl bg-[#F2EDE4]/70 border border-[#E2DACB] p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
        {label}
      </div>
      <div className={`mt-1 text-sm font-bold text-[#092E2F] ${mono ? 'font-mono' : ''}`}>
        {value}
      </div>
    </div>
  );
}
