import { useEffect, useState, type FormEvent } from 'react';
import { feeService, paymentService } from '../../services';
import type {
  DotThuResponse,
  GenerateResultResponse,
  LoaiKhoanThuResponse,
  NoticeDetailResponse,
} from '../../types/fee';
import {
  HINH_THUC_TT_LABELS,
  TRANG_THAI_THONG_BAO_BADGES,
  TRANG_THAI_THONG_BAO_LABELS,
} from '../../constants/labels';
import { getBlobErrorMessage, getErrorMessage } from '../../utils/error';
import { formatDate, formatDateTime, formatVnd } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

export function UpdateFeePriceModal({
  feeType,
  onClose,
  onUpdated,
}: {
  feeType: LoaiKhoanThuResponse;
  onClose: () => void;
  onUpdated: (updated: LoaiKhoanThuResponse) => void;
}) {
  const toast = useToast();
  const [donGia, setDonGia] = useState(String(feeType.donGia));
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const parsed = Number(donGia);
    if (!Number.isFinite(parsed) || parsed <= 0) {
      setError('Đơn giá phải lớn hơn 0');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await feeService.updatePrice(feeType.maLKT, { donGia: parsed });
      toast.success(`Đã cập nhật đơn giá ${updated.tenLKT} thành ${formatVnd(updated.donGia)}`);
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
            <h3 className="text-base font-bold text-[#092E2F]">Cập nhật đơn giá khoản thu</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {feeType.tenLKT} ({feeType.maLKT})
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
              Đơn giá mới (
              {feeType.cachTinh === 'THEO_DIEN_TICH'
                ? 'VNĐ / m² / tháng'
                : feeType.cachTinh === 'THEO_PHUONG_TIEN'
                  ? 'VNĐ / xe / tháng'
                  : 'VNĐ'}
              ) *
            </label>
            <input
              type="number"
              required
              min="0.01"
              step="0.01"
              value={donGia}
              onChange={(e) => setDonGia(e.target.value)}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
            <p className="mt-1.5 text-[11px] text-[#78716C]">
              Đơn giá hiện tại: <span className="font-mono font-semibold">{formatVnd(feeType.donGia)}</span>.
              Thông báo đã phát hành trước đó vẫn giữ nguyên đơn giá cũ.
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
              {submitting ? 'Đang lưu...' : 'Lưu đơn giá'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CreateFeeTypeModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (created: LoaiKhoanThuResponse) => void;
}) {
  const toast = useToast();
  const [tenLKT, setTenLKT] = useState('');
  const [moTa, setMoTa] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (!tenLKT.trim()) {
      setError('Tên khoản thu không được để trống');
      return;
    }

    setSubmitting(true);
    try {
      const created = await feeService.createVoluntaryType({
        tenLKT: tenLKT.trim(),
        moTa: moTa.trim() || undefined,
      });
      toast.success(`Đã tạo quỹ tự nguyện "${created.tenLKT}"`);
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
        className="animate-modal-in w-full max-w-md rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4]">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">Tạo quỹ đóng góp tự nguyện</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Dùng để mở các đợt quyên góp, ủng hộ cho cư dân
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
              Tên quỹ / khoản đóng góp *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={tenLKT}
              onChange={(e) => setTenLKT(e.target.value)}
              placeholder="Ví dụ: Quỹ Khuyến học 2026"
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Mô tả</label>
            <textarea
              rows={3}
              maxLength={1000}
              value={moTa}
              onChange={(e) => setMoTa(e.target.value)}
              placeholder="Mục đích sử dụng quỹ..."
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
              {submitting ? 'Đang tạo...' : 'Tạo quỹ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CreateCampaignModal({
  voluntaryTypes,
  onClose,
  onCreated,
}: {
  voluntaryTypes: LoaiKhoanThuResponse[];
  onClose: () => void;
  onCreated: (created: DotThuResponse) => void;
}) {
  const toast = useToast();
  const activeFunds = voluntaryTypes.filter(
    (t) => t.loaiThu === 'TU_NGUYEN' && t.trangThai === 'HOAT_DONG',
  );
  const [maLKT, setMaLKT] = useState(activeFunds[0]?.maLKT ?? '');
  const [tenDotThu, setTenDotThu] = useState('');
  const [ngayBatDau, setNgayBatDau] = useState(todayIso());
  const [hanNop, setHanNop] = useState(todayIso());
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!maLKT) {
      setError('Vui lòng chọn quỹ đóng góp');
      return;
    }
    if (!tenDotThu.trim()) {
      setError('Tên đợt đóng góp không được để trống');
      return;
    }
    if (hanNop < ngayBatDau) {
      setError('Hạn đóng góp phải sau hoặc bằng ngày bắt đầu');
      return;
    }

    setSubmitting(true);
    try {
      const created = await feeService.createCampaign({
        tenDotThu: tenDotThu.trim(),
        maLKT,
        ngayBatDau,
        hanNop,
      });
      toast.success(`Đã mở đợt đóng góp "${created.tenDotThu}"`);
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
        className="animate-modal-in w-full max-w-lg rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4]">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">Mở đợt đóng góp tự nguyện</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Các đợt đang mở sẽ hiển thị ngay tại quầy thu tiền để cư dân ủng hộ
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
              Quỹ tự nguyện *
            </label>
            <select
              value={maLKT}
              onChange={(e) => setMaLKT(e.target.value)}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            >
              {activeFunds.length === 0 ? (
                <option value="">Chưa có quỹ tự nguyện nào</option>
              ) : (
                activeFunds.map((f) => (
                  <option key={f.maLKT} value={f.maLKT}>
                    {f.tenLKT} ({f.maLKT})
                  </option>
                ))
              )}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
              Tên đợt đóng góp *
            </label>
            <input
              type="text"
              required
              maxLength={150}
              value={tenDotThu}
              onChange={(e) => setTenDotThu(e.target.value)}
              placeholder="Ví dụ: Ủng hộ Tết thiếu nhi 2026"
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>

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
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Hạn đóng góp *
              </label>
              <input
                type="date"
                required
                min={ngayBatDau}
                value={hanNop}
                onChange={(e) => setHanNop(e.target.value)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>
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
              disabled={submitting || activeFunds.length === 0}
              className="rounded-xl bg-[#0B3B3C] px-4 py-2 text-sm font-semibold text-white hover:bg-[#124E4F] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? 'Đang lưu...' : 'Mở đợt đóng góp'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function CreatePeriodModal({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (created: DotThuResponse) => void;
}) {
  const toast = useToast();
  const now = new Date();
  const [thang, setThang] = useState(now.getMonth() + 1);
  const [nam, setNam] = useState(now.getFullYear());
  const defaultStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const defaultDue = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-20`;
  const [ngayBatDau, setNgayBatDau] = useState(defaultStart);
  const [hanNop, setHanNop] = useState(defaultDue);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  function syncMonthDates(nextMonth: number, nextYear: number) {
    if (nextMonth >= 1 && nextMonth <= 12 && nextYear >= 2020 && nextYear <= 2100) {
      const mm = String(nextMonth).padStart(2, '0');
      setNgayBatDau(`${nextYear}-${mm}-01`);
      setHanNop(`${nextYear}-${mm}-20`);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (thang < 1 || thang > 12) {
      setError('Tháng phải từ 1 đến 12');
      return;
    }
    if (nam < 2020 || nam > 2100) {
      setError('Năm không hợp lệ');
      return;
    }
    if (hanNop < ngayBatDau) {
      setError('Hạn nộp phải sau hoặc bằng ngày bắt đầu');
      return;
    }

    setSubmitting(true);
    try {
      const created = await feeService.createPeriod({ thang, nam, ngayBatDau, hanNop });
      toast.success(`Đã tạo ${created.tenDotThu} (${created.maDT})`);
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
        className="animate-modal-in w-full max-w-lg rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4]">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">Lập đợt thu phí tháng mới</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Sau khi tạo kỳ thu, bạn có thể xem trước số liệu và phát hành thông báo tới từng hộ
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

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Tháng *</label>
              <select
                value={thang}
                onChange={(e) => {
                  const m = Number(e.target.value);
                  setThang(m);
                  syncMonthDates(m, nam);
                }}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              >
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                  <option key={m} value={m}>
                    Tháng {String(m).padStart(2, '0')}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Năm *</label>
              <input
                type="number"
                required
                min={2020}
                max={2100}
                value={nam}
                onChange={(e) => {
                  const y = Number(e.target.value);
                  setNam(y);
                  syncMonthDates(thang, y);
                }}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>
          </div>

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
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Hạn nộp *</label>
              <input
                type="date"
                required
                min={ngayBatDau}
                value={hanNop}
                onChange={(e) => setHanNop(e.target.value)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>
          </div>

          <div className="rounded-xl border border-[#D8CFC0] bg-[#F2EDE4]/70 px-3.5 py-2.5 text-xs text-[#44403C]">
            Mã đợt dự kiến:{' '}
            <span className="font-mono font-bold text-[#0B3B3C]">
              DT{nam}
              {String(thang).padStart(2, '0')}
            </span>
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
              {submitting ? 'Đang tạo...' : 'Tạo đợt thu'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function PeriodGenerateModal({
  initialMaDT,
  knownPeriods,
  onClose,
  onGenerated,
}: {
  initialMaDT?: string;
  knownPeriods: Array<{ maDT: string; label: string }>;
  onClose: () => void;
  onGenerated: (result: GenerateResultResponse) => void;
}) {
  const toast = useToast();
  const now = new Date();
  const fallbackMaDT = `DT${now.getFullYear()}${String(now.getMonth() + 1).padStart(2, '0')}`;
  const [maDT, setMaDT] = useState(initialMaDT || knownPeriods[0]?.maDT || fallbackMaDT);
  const [preview, setPreview] = useState<GenerateResultResponse | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setPreview(null);
    setError(null);
  }, [maDT]);

  async function handlePreview() {
    if (!maDT.trim()) {
      setError('Vui lòng nhập hoặc chọn mã đợt thu (ví dụ DT202612)');
      return;
    }
    setError(null);
    setLoadingPreview(true);
    try {
      const res = await feeService.previewPeriod(maDT.trim().toUpperCase());
      setPreview(res);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleGenerate() {
    if (!maDT.trim()) return;
    setError(null);
    setGenerating(true);
    try {
      const res = await feeService.generatePeriod(maDT.trim().toUpperCase());
      toast.success(
        `Đã phát hành ${res.soHoTaoMoi} thông báo cho đợt ${res.maDT} (bỏ qua ${res.soHoBoQua} hộ)`,
      );
      onGenerated(res);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-xl rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4]">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">
              Xem trước &amp; Phát hành thông báo thu
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Tính phí dịch vụ, quản lý, phí gửi xe đang hoạt động, khoản thu hộ (nếu đã nhập) và tổng hợp nợ cũ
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

        <div className="p-6 space-y-4">
          {error && (
            <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-3.5 py-2.5 text-sm text-[#BE314F]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
            <div className="sm:col-span-8">
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Mã đợt thu tháng (VD: DT202612)
              </label>
              <input
                type="text"
                value={maDT}
                onChange={(e) => setMaDT(e.target.value.toUpperCase())}
                placeholder="DT202612"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>
            <div className="sm:col-span-4">
              <button
                type="button"
                disabled={loadingPreview || generating}
                onClick={() => void handlePreview()}
                className="w-full rounded-xl border border-[#0B3B3C] bg-white hover:bg-[#EDF2F0] px-4 py-2 text-sm font-semibold text-[#0B3B3C] disabled:opacity-60 cursor-pointer transition-colors"
              >
                {loadingPreview ? 'Đang tính...' : 'Xem trước'}
              </button>
            </div>
          </div>

          {knownPeriods.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-[11px] font-medium text-[#78716C] mr-1">Chọn nhanh:</span>
              {knownPeriods.map((p) => (
                <button
                  key={p.maDT}
                  type="button"
                  onClick={() => setMaDT(p.maDT)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11px] font-mono cursor-pointer transition-colors ${
                    maDT === p.maDT
                      ? 'bg-[#0B3B3C] text-white border-[#0B3B3C]'
                      : 'bg-[#F2EDE4] text-[#44403C] border-[#D8CFC0] hover:bg-[#E6DFD3]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          )}

          {preview && (
            <div className="rounded-2xl border border-[#C8DAD4] bg-[#EDF2F0] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-[#0B3B3C]">
                  Kết quả dự kiến · {preview.maDT}
                </span>
                <span className="font-mono text-xs text-[#57534E]">
                  {preview.soHoTaoMoi} hộ tạo mới · {preview.soHoBoQua} hộ bỏ qua
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="rounded-xl bg-white border border-[#D8CFC0] p-3">
                  <div className="text-[11px] text-[#78716C]">Tổng phát sinh kỳ này</div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#092E2F]">
                    {formatVnd(preview.tongPhatSinh)}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#D8CFC0] p-3">
                  <div className="text-[11px] text-[#78716C]">Tổng nợ cũ tồn đọng</div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#8F6820]">
                    {formatVnd(preview.tongNoCu)}
                  </div>
                </div>
                <div className="rounded-xl bg-white border border-[#B3DEC9] p-3">
                  <div className="text-[11px] text-[#0B5A48]">Tổng phải thu dự kiến</div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#0B5A48]">
                    {formatVnd(preview.tongPhaiThu)}
                  </div>
                </div>
              </div>

              {preview.soHoTaoMoi === 0 && (
                <p className="text-xs text-[#8F6820]">
                  Không có hộ mới nào cần lập thông báo (tất cả hộ đang ở đã có thông báo cho đợt này hoặc không phát sinh phí).
                </p>
              )}
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={generating || loadingPreview || (preview !== null && preview.soHoTaoMoi === 0)}
              onClick={() => void handleGenerate()}
              className="rounded-xl bg-[#C9A25B] hover:bg-[#D4B06A] px-4 py-2 text-sm font-bold text-[#092E2F] disabled:opacity-60 cursor-pointer transition-colors"
            >
              {generating ? 'Đang phát hành...' : 'Phát hành thông báo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function NoticeDetailModal({
  maTB,
  onClose,
}: {
  maTB: string;
  onClose: () => void;
}) {
  const toast = useToast();
  const [detail, setDetail] = useState<NoticeDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [openingPdfMaTT, setOpeningPdfMaTT] = useState<string | null>(null);

  async function handleOpenReceiptPdf(maTT: string) {
    if (openingPdfMaTT) return;
    setOpeningPdfMaTT(maTT);
    try {
      await paymentService.openReceiptPdf(maTT);
    } catch (err) {
      toast.error(await getBlobErrorMessage(err, `Không thể mở phiếu thu PDF (${maTT})`));
    } finally {
      setOpeningPdfMaTT(null);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    feeService
      .getNoticeDetail(maTB)
      .then((res) => {
        if (active) setDetail(res);
      })
      .catch((err) => {
        const msg = getErrorMessage(err);
        if (active) setError(msg);
        toast.error(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [maTB, toast]);

  const tb = detail?.thongBao;
  const daNopKyNay = detail?.daNopKyNay ?? 0;
  const conNoKyNay = detail?.conNoKyNay ?? (tb ? Math.max(0, tb.tienPhatSinhKyNay - daNopKyNay) : 0);
  const tongNoHienTaiHo = detail?.tongNoHienTaiHo;
  const daTraNoCuSauLap = detail?.daTraNoCuSauLap ?? 0;
  const noCuConLaiHienTai = detail?.noCuConLaiHienTai;
  const lichSuThu = detail?.lichSuThu ?? [];
  const priorPaymentsAfterCount = lichSuThu.filter((p) => p.phamVi === 'NO_KY_TRUOC').length;
  const hasPriorDebtChange =
    tb !== undefined &&
    tb.noCuTonDong > 0 &&
    (daTraNoCuSauLap > 0 ||
      (noCuConLaiHienTai !== undefined &&
        Math.round(noCuConLaiHienTai) !== Math.round(tb.noCuTonDong)));
  const snapshotMismatch =
    tb !== undefined &&
    tongNoHienTaiHo !== undefined &&
    Math.round(tongNoHienTaiHo) !== Math.round(conNoKyNay + tb.noCuTonDong);

  function formatQuantityWithUnit(soLuong: number | null, donVi?: string | null): string {
    if (soLuong === null || soLuong === undefined) return '—';
    const cleanNum = Number(soLuong).toLocaleString('vi-VN', { maximumFractionDigits: 2 });
    return donVi ? `${cleanNum} ${donVi}` : cleanNum;
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4] shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">Chi tiết thông báo thu · {maTB}</h3>
            {tb && (
              <p className="text-xs text-[#57534E] mt-0.5">
                Phòng {tb.soCanHo} · {tb.tenHo} · Kỳ {tb.kyThu} · Lập {formatDate(tb.ngayLap)} → Hạn{' '}
                {formatDate(tb.hanNop)}
              </p>
            )}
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
              <div className="h-20 rounded-xl bg-[#E6DFD3]/70 animate-pulse" />
              <div className="h-36 rounded-xl bg-[#E6DFD3]/70 animate-pulse" />
            </div>
          ) : error ? (
            <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-4 py-3 text-sm text-[#BE314F]">
              {error}
            </div>
          ) : detail && tb ? (
            <>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-[#D8CFC0] bg-white p-3">
                  <div className="text-[11px] text-[#78716C]">Trạng thái kỳ này</div>
                  <span
                    className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                      TRANG_THAI_THONG_BAO_BADGES[tb.trangThai]
                    }`}
                  >
                    {TRANG_THAI_THONG_BAO_LABELS[tb.trangThai]}
                  </span>
                </div>
                <div className="rounded-xl border border-[#D8CFC0] bg-white p-3">
                  <div className="text-[11px] text-[#78716C]">Phát sinh kỳ này</div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#092E2F]">
                    {formatVnd(tb.tienPhatSinhKyNay)}
                  </div>
                  <div className="text-[10px] text-[#78716C] mt-0.5">
                    Còn thiếu kỳ này: {formatVnd(conNoKyNay)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3]/70 p-3">
                  <div className="text-[11px] text-[#8F6820]">Tổng lúc lập ({formatDate(tb.ngayLap)})</div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#8F6820]">
                    {formatVnd(tb.tongSoTien)}
                  </div>
                  <div className="text-[10px] text-[#8F6820] mt-0.5">
                    Gồm nợ cũ lúc lập: {formatVnd(tb.noCuTonDong)}
                  </div>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    (tongNoHienTaiHo ?? 0) > 0
                      ? 'border-[#F1C4CC] bg-[#FBECEF]'
                      : 'border-[#B3DEC9] bg-[#E6F4EE]'
                  }`}
                >
                  <div
                    className={`text-[11px] ${
                      (tongNoHienTaiHo ?? 0) > 0 ? 'text-[#BE314F]' : 'text-[#0B5A48]'
                    }`}
                  >
                    Tổng nợ hiện tại của hộ
                  </div>
                  <div
                    className={`mt-1 font-mono text-sm font-bold ${
                      (tongNoHienTaiHo ?? 0) > 0 ? 'text-[#BE314F]' : 'text-[#0B5A48]'
                    }`}
                  >
                    {formatVnd(tongNoHienTaiHo ?? conNoKyNay)}
                  </div>
                  <div className="text-[10px] text-[#57534E] mt-0.5">
                    Số dư thực tế tính đến hiện tại
                  </div>
                </div>
              </div>

              {(hasPriorDebtChange || snapshotMismatch) && (
                <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3] px-4 py-3 text-xs text-[#8F6820] space-y-2.5">
                  <div>
                    <strong>Đối chiếu nợ kỳ trước:</strong> Mục <em>Nợ cũ lúc lập</em> (
                    <span className="font-mono font-semibold">{formatVnd(tb.noCuTonDong)}</span>) là
                    số dư chốt tại ngày lập thông báo{' '}
                    <span className="font-mono font-semibold">{formatDate(tb.ngayLap)}</span>.
                  </div>

                  {hasPriorDebtChange && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1">
                      <div className="rounded-lg bg-white/80 border border-[#F2D69E]/80 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-[#8F6820]">
                          Nợ cũ lúc lập ({formatDate(tb.ngayLap)})
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-bold text-[#092E2F]">
                          {formatVnd(tb.noCuTonDong)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/80 border border-[#B3DEC9] px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-[#0B5A48]">
                          Trả thêm nợ cũ sau lập ({priorPaymentsAfterCount} lần)
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-bold text-[#0B5A48]">
                          − {formatVnd(daTraNoCuSauLap)}
                        </div>
                      </div>
                      <div className="rounded-lg bg-white/80 border border-[#F1C4CC] px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-[#BE314F]">
                          Nợ kỳ trước còn hiện tại
                        </div>
                        <div className="mt-0.5 font-mono text-sm font-bold text-[#BE314F]">
                          {formatVnd(noCuConLaiHienTai ?? Math.max(0, tb.noCuTonDong - daTraNoCuSauLap))}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="text-[11px] text-[#785517]">
                    Tổng nợ thực tế hiện tại của hộ ={' '}
                    <span className="font-mono font-bold text-[#092E2F]">
                      {formatVnd(tongNoHienTaiHo ?? 0)}
                    </span>{' '}
                    (không cộng trùng khoản đã nộp sau ngày lập).
                  </div>
                </div>
              )}

              <div className="rounded-xl border border-[#D8CFC0] overflow-hidden">
                <table className="w-full divide-y divide-[#E2DACB] text-sm">
                  <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
                    <tr>
                      <th className="px-4 py-2.5">Khoản mục</th>
                      <th className="px-3 py-2.5 text-right">Đơn vị</th>
                      <th className="px-3 py-2.5 text-right">Đơn giá</th>
                      <th className="px-3 py-2.5 text-right">Thành tiền</th>
                      <th className="px-4 py-2.5 text-right">Đã nộp</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {detail.cacDong.map((line, idx) => (
                      <tr
                        key={`${line.loai}-${idx}`}
                        className={
                          line.loai === 'NO_KY_TRUOC'
                            ? 'bg-[#FDF4E3]/70'
                            : 'odd:bg-[#FCFBF8] even:bg-[#F4EFE6]'
                        }
                      >
                        <td className="px-4 py-2.5 text-xs font-medium text-[#1C1917]">
                          {line.moTa}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs text-[#57534E] whitespace-nowrap">
                          {formatQuantityWithUnit(line.soLuong, line.donVi)}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs text-[#57534E]">
                          {line.donGia !== null ? formatVnd(line.donGia) : '—'}
                        </td>
                        <td className="px-3 py-2.5 text-right font-mono text-xs font-semibold text-[#092E2F]">
                          {formatVnd(line.thanhTien)}
                        </td>
                        <td className="px-4 py-2.5 text-right font-mono text-xs text-[#0B5A48]">
                          {line.daThanhToan !== null ? formatVnd(line.daThanhToan) : '—'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Lịch sử các lần thu / gạch nợ liên quan */}
              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#092E2F]">
                    Lịch sử các lần thu / gạch nợ ({lichSuThu.length} đợt)
                  </h4>
                  {lichSuThu.length > 0 && (
                    <span className="text-[11px] text-[#57534E]">
                      Hiển thị theo thứ tự thời gian nộp tiền (gồm cả lần trả nợ kỳ trước sau ngày lập)
                    </span>
                  )}
                </div>

                {lichSuThu.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[#D8CFC0] bg-[#F2EDE4]/40 px-4 py-4 text-center text-xs text-[#78716C]">
                    Chưa có giao dịch thu tiền nào cho thông báo này.
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#D8CFC0] overflow-x-auto">
                    <table className="w-full divide-y divide-[#E2DACB] text-xs">
                      <thead className="bg-[#F2EDE4] text-left text-[11px] font-semibold uppercase tracking-wider text-[#44403C]">
                        <tr>
                          <th className="px-3.5 py-2.5">Lần thu / Mã phiếu</th>
                          <th className="px-3 py-2.5">Ngày nộp</th>
                          <th className="px-3 py-2.5">Áp dụng cho</th>
                          <th className="px-3 py-2.5">Hình thức &amp; Ghi chú</th>
                          <th className="px-3 py-2.5 text-right">Số tiền gạch</th>
                          <th className="px-3.5 py-2.5 text-right">Phiếu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DEC9]">
                        {lichSuThu.map((pay, idx) => {
                          const isPrior = pay.phamVi === 'NO_KY_TRUOC';
                          const methodLabel =
                            (HINH_THUC_TT_LABELS as Record<string, string>)[pay.hinhThucTT] ??
                            pay.hinhThucTT;
                          return (
                            <tr
                              key={`${pay.maTT}-${pay.phamVi}-${pay.kyThuDuocTru}-${idx}`}
                              className={isPrior ? 'bg-[#FDF4E3]/45' : 'odd:bg-[#FCFBF8] even:bg-[#F4EFE6]'}
                            >
                              <td className="px-3.5 py-2.5 whitespace-nowrap">
                                <div className="font-semibold text-[#092E2F]">Đợt {idx + 1}</div>
                                <div className="font-mono text-[11px] text-[#78716C]">{pay.maTT}</div>
                              </td>
                              <td className="px-3 py-2.5 font-mono text-[11px] text-[#44403C] whitespace-nowrap">
                                {formatDateTime(pay.ngayNop)}
                              </td>
                              <td className="px-3 py-2.5 whitespace-nowrap">
                                <span
                                  className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                                    isPrior
                                      ? 'border-[#F2D69E] bg-[#FDF4E3] text-[#8F6820]'
                                      : 'border-[#B3DEC9] bg-[#E6F4EE] text-[#0B5A48]'
                                  }`}
                                >
                                  {isPrior
                                    ? `Trừ nợ kỳ ${pay.kyThuDuocTru} (sau lập)`
                                    : `Trừ kỳ ${pay.kyThuDuocTru}`}
                                </span>
                              </td>
                              <td className="px-3 py-2.5 text-[#44403C]">
                                <div className="font-medium text-[#1C1917]">{methodLabel}</div>
                                {pay.ghiChu && (
                                  <div className="text-[11px] text-[#78716C]">{pay.ghiChu}</div>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-right font-mono font-bold text-[#0B5A48] whitespace-nowrap">
                                {formatVnd(pay.soTienGach)}
                              </td>
                              <td className="px-3.5 py-2.5 text-right whitespace-nowrap">
                                <button
                                  type="button"
                                  disabled={openingPdfMaTT !== null}
                                  onClick={() => void handleOpenReceiptPdf(pay.maTT)}
                                  className="rounded-lg border border-[#C9A25B] bg-[#FDF4E3] hover:bg-[#C9A25B] px-2 py-1 text-[11px] font-semibold text-[#092E2F] disabled:opacity-50 cursor-pointer transition-colors"
                                >
                                  {openingPdfMaTT === pay.maTT ? '...' : 'PDF'}
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}
