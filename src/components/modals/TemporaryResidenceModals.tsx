import { useState, type FormEvent } from 'react';
import { temporaryResidenceService } from '../../services';
import type {
  LoaiKhaiBao,
  NhanKhauResponse,
  TamTruTamVangRequest,
  TamTruTamVangResponse,
  TrangThaiKhaiBao,
} from '../../types/resident';
import {
  CCCD_REGEX,
  LOAI_KHAI_BAO_LABELS,
  PHONE_REGEX,
  TRANG_THAI_KHAI_BAO_LABELS,
} from '../../constants/labels';
import { getErrorMessage } from '../../utils/error';
import { useToast } from '../ui/ToastProvider';

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

const ALL_STATUSES: TrangThaiKhaiBao[] = ['HIEU_LUC', 'HET_HAN', 'DA_HUY'];

export function CreateTemporaryResidenceModal({
  residents,
  onClose,
  onCreated,
}: {
  residents: NhanKhauResponse[];
  onClose: () => void;
  onCreated: (created: TamTruTamVangResponse) => void;
}) {
  const toast = useToast();
  const [loaiKhaiBao, setLoaiKhaiBao] = useState<LoaiKhaiBao>('TAM_TRU');
  const [isNewPerson, setIsNewPerson] = useState(false);

  const [maCuDan, setMaCuDan] = useState(residents[0]?.maCuDan ?? '');
  const [hoTen, setHoTen] = useState('');
  const [ngaySinh, setNgaySinh] = useState('');
  const [gioiTinh, setGioiTinh] = useState('Nam');
  const [soCCCD, setSoCCCD] = useState('');
  const [soDienThoai, setSoDienThoai] = useState('');

  const [ngayBatDau, setNgayBatDau] = useState(todayIso());
  const [ngayKetThuc, setNgayKetThuc] = useState(todayIso());
  const [diaChiLienQuan, setDiaChiLienQuan] = useState('');
  const [lyDo, setLyDo] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const useNewPersonForm = loaiKhaiBao === 'TAM_TRU' && isNewPerson;

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (ngayKetThuc < ngayBatDau) {
      setError('Ngày kết thúc không được nhỏ hơn ngày bắt đầu');
      return;
    }

    if (useNewPersonForm) {
      if (!hoTen.trim() || !ngaySinh || !gioiTinh.trim()) {
        setError('Khai báo tạm trú cho người mới cần nhập đủ: họ tên, ngày sinh, giới tính');
        return;
      }
      const trimmedCCCD = soCCCD.trim();
      const trimmedPhone = soDienThoai.trim();
      if (trimmedCCCD && !CCCD_REGEX.test(trimmedCCCD)) {
        setError('Số CCCD phải gồm đúng 12 chữ số');
        return;
      }
      if (trimmedPhone && !PHONE_REGEX.test(trimmedPhone)) {
        setError('Số điện thoại không hợp lệ (bắt đầu bằng 0 hoặc +84, rồi 9 chữ số)');
        return;
      }
    } else if (!maCuDan) {
      setError('Vui lòng chọn cư dân hiện hữu');
      return;
    }

    const payload: TamTruTamVangRequest = {
      loaiKhaiBao,
      ngayBatDau,
      ngayKetThuc,
      diaChiLienQuan: diaChiLienQuan.trim(),
      lyDo: lyDo.trim(),
      ...(useNewPersonForm
        ? {
            hoTen: hoTen.trim(),
            ngaySinh,
            gioiTinh,
            soCCCD: soCCCD.trim(),
            soDienThoai: soDienThoai.trim(),
          }
        : {
            maCuDan,
          }),
    };

    setSubmitting(true);
    try {
      const created = await temporaryResidenceService.create(payload);
      toast.success(
        `Đã lập phiếu ${LOAI_KHAI_BAO_LABELS[created.loaiKhaiBao]} cho ${created.hoTen}`,
      );
      onCreated(created);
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
        className="animate-modal-in w-full max-w-xl max-h-[92vh] flex flex-col rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4] shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">Lập phiếu Tạm trú / Tạm vắng</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Tạm vắng bắt buộc chọn cư dân hiện hữu; Tạm trú hỗ trợ thêm mới người đến lần đầu
            </p>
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

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-3.5 py-2.5 text-sm text-[#BE314F]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Loại khai báo *
              </label>
              <select
                value={loaiKhaiBao}
                onChange={(e) => {
                  const val = e.target.value as LoaiKhaiBao;
                  setLoaiKhaiBao(val);
                  if (val === 'TAM_VANG') setIsNewPerson(false);
                }}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              >
                <option value="TAM_TRU">Tạm trú</option>
                <option value="TAM_VANG">Tạm vắng</option>
              </select>
            </div>

            {loaiKhaiBao === 'TAM_TRU' && (
              <label className="flex items-center gap-2 pb-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNewPerson}
                  onChange={(e) => setIsNewPerson(e.target.checked)}
                  className="h-4 w-4 accent-[#0B3B3C]"
                />
                <span className="text-xs font-medium text-[#44403C]">
                  Người mới chưa có hồ sơ nhân khẩu
                </span>
              </label>
            )}
          </div>

          {!useNewPersonForm ? (
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Chọn cư dân *
              </label>
              <select
                required
                value={maCuDan}
                onChange={(e) => setMaCuDan(e.target.value)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              >
                <option value="">-- Chọn cư dân --</option>
                {residents.map((r) => (
                  <option key={r.maCuDan} value={r.maCuDan}>
                    {r.hoTen} ({r.maCuDan})
                    {r.soCanHo ? ` — Phòng ${r.soCanHo}` : ''}
                    {r.soCCCD ? ` · ${r.soCCCD}` : ''}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="rounded-xl border border-[#D8CFC0] bg-[#F2EDE4]/55 p-4 space-y-3.5">
              <div className="text-xs font-bold uppercase tracking-wider text-[#092E2F]">
                Thông tin người tạm trú mới
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#44403C] mb-1">
                    Họ và tên *
                  </label>
                  <input
                    type="text"
                    required
                    value={hoTen}
                    onChange={(e) => setHoTen(e.target.value)}
                    placeholder="Trần Thị Minh"
                    className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-xs font-semibold text-[#44403C] mb-1">
                      Ngày sinh *
                    </label>
                    <input
                      type="date"
                      required
                      max={todayIso()}
                      value={ngaySinh}
                      onChange={(e) => setNgaySinh(e.target.value)}
                      className="w-full rounded-xl border border-[#D8CFC0] bg-white px-2.5 py-2 font-mono text-xs text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#44403C] mb-1">
                      Giới tính *
                    </label>
                    <select
                      value={gioiTinh}
                      onChange={(e) => setGioiTinh(e.target.value)}
                      className="w-full rounded-xl border border-[#D8CFC0] bg-white px-2.5 py-2 text-xs text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                    >
                      <option value="Nam">Nam</option>
                      <option value="Nữ">Nữ</option>
                      <option value="Khác">Khác</option>
                    </select>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#44403C] mb-1">
                    Số CCCD (12 chữ số)
                  </label>
                  <input
                    type="text"
                    maxLength={12}
                    value={soCCCD}
                    onChange={(e) => setSoCCCD(e.target.value)}
                    placeholder="001095012345"
                    className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#44403C] mb-1">
                    Số điện thoại
                  </label>
                  <input
                    type="text"
                    maxLength={15}
                    value={soDienThoai}
                    onChange={(e) => setSoDienThoai(e.target.value)}
                    placeholder="0912345678"
                    className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Ngày bắt đầu *
              </label>
              <input
                type="date"
                required
                value={ngayBatDau}
                onChange={(e) => setNgayBatDau(e.target.value)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Ngày kết thúc *
              </label>
              <input
                type="date"
                required
                min={ngayBatDau}
                value={ngayKetThuc}
                onChange={(e) => setNgayKetThuc(e.target.value)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
              {loaiKhaiBao === 'TAM_TRU'
                ? 'Địa chỉ tạm trú / Phòng liên quan *'
                : 'Địa chỉ nơi đến tạm vắng *'}
            </label>
            <input
              type="text"
              required
              value={diaChiLienQuan}
              onChange={(e) => setDiaChiLienQuan(e.target.value)}
              placeholder={
                loaiKhaiBao === 'TAM_TRU'
                  ? 'VD: Phòng 101 BlueMoon (thường trú tại Nam Định)'
                  : 'VD: Quận 1, TP. Hồ Chí Minh'
              }
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Lý do *</label>
            <textarea
              required
              rows={2}
              value={lyDo}
              onChange={(e) => setLyDo(e.target.value)}
              placeholder="Công tác / Thăm thân / Học tập..."
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>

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
              {submitting ? 'Đang lưu...' : 'Lập phiếu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TemporaryResidenceStatusModal({
  record,
  onClose,
  onUpdated,
}: {
  record: TamTruTamVangResponse;
  onClose: () => void;
  onUpdated: (updated: TamTruTamVangResponse) => void;
}) {
  const toast = useToast();
  const [status, setStatus] = useState<TrangThaiKhaiBao>(record.trangThai);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const updated = await temporaryResidenceService.updateStatus(record.maKhaiBao, {
        trangThai: status,
      });
      toast.success(
        `Đã cập nhật phiếu #${record.maKhaiBao} sang trạng thái ${TRANG_THAI_KHAI_BAO_LABELS[status]}`,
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
              Cập nhật trạng thái phiếu #{record.maKhaiBao}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {record.hoTen} ({LOAI_KHAI_BAO_LABELS[record.loaiKhaiBao]})
            </p>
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
              Trạng thái phiếu
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TrangThaiKhaiBao)}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            >
              {ALL_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {TRANG_THAI_KHAI_BAO_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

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
              {submitting ? 'Đang lưu...' : 'Xác nhận'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function TemporaryResidenceEndDateModal({
  record,
  onClose,
  onUpdated,
}: {
  record: TamTruTamVangResponse;
  onClose: () => void;
  onUpdated: (updated: TamTruTamVangResponse) => void;
}) {
  const toast = useToast();
  const [ngayKetThuc, setNgayKetThuc] = useState(record.ngayKetThuc);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!ngayKetThuc) {
      setError('Ngày kết thúc không được để trống');
      return;
    }
    if (ngayKetThuc < record.ngayBatDau) {
      setError('Ngày kết thúc không được nhỏ hơn ngày bắt đầu');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await temporaryResidenceService.updateEndDate(record.maKhaiBao, {
        ngayKetThuc,
      });
      toast.success(`Đã cập nhật ngày kết thúc phiếu #${record.maKhaiBao}`);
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
              Sửa ngày kết thúc phiếu #{record.maKhaiBao}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {record.hoTen} ({LOAI_KHAI_BAO_LABELS[record.loaiKhaiBao]}) · Từ {record.ngayBatDau}
            </p>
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
              Ngày kết thúc mới *
            </label>
            <input
              type="date"
              required
              min={record.ngayBatDau}
              value={ngayKetThuc}
              onChange={(e) => setNgayKetThuc(e.target.value)}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-[#78716C]">
              Dùng để gia hạn thêm hoặc rút ngắn khi cư dân/khách về sớm hơn dự kiến.
            </p>
          </div>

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
              {submitting ? 'Đang lưu...' : 'Lưu thay đổi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
