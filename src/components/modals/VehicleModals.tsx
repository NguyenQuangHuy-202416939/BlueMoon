import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { vehicleService } from '../../services/vehicleService';
import {
  LOAI_XE_LABELS,
  type HoDangOOption,
  type LoaiXe,
  type PhuongTienResponse,
} from '../../types/vehicle';
import { getErrorMessage } from '../../utils/error';
import { formatDate } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';

function normalizeSearch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
}

function formatHouseholdLabel(h: HoDangOOption): string {
  const owner = h.tenChuHo ?? h.tenHo ?? h.maHGD;
  return `Phòng ${h.soCanHo} · ${owner} (${h.maHGD})`;
}

export function VehicleFormModal({
  editing,
  households,
  onClose,
  onSaved,
}: {
  editing: PhuongTienResponse | null;
  households: HoDangOOption[];
  onClose: () => void;
  onSaved: (saved: PhuongTienResponse) => void;
}) {
  const toast = useToast();
  const isEdit = Boolean(editing);

  const initialHousehold = useMemo(() => {
    if (editing) {
      return households.find((h) => h.maHGD === editing.maHGD) ?? null;
    }
    return households[0] ?? null;
  }, [editing, households]);

  const [maHGD, setMaHGD] = useState(editing?.maHGD ?? initialHousehold?.maHGD ?? '');
  const [householdQuery, setHouseholdQuery] = useState(() => {
    if (initialHousehold) return formatHouseholdLabel(initialHousehold);
    if (editing) {
      return `Phòng ${editing.soCanHo ?? '—'} · ${editing.tenChuHo ?? editing.tenHo ?? editing.maHGD} (${editing.maHGD})`;
    }
    return '';
  });
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const pickerRef = useRef<HTMLDivElement>(null);

  const [loaiXe, setLoaiXe] = useState<LoaiXe>(editing?.loaiXe ?? 'XE_MAY');
  const [bienSoXe, setBienSoXe] = useState(editing?.bienSoXe ?? '');
  const [ngayBatDauGui, setNgayBatDauGui] = useState(editing?.ngayBatDauGui ?? todayIso());

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!dropdownOpen) return;
    function handleOutside(e: MouseEvent) {
      if (pickerRef.current && !pickerRef.current.contains(e.target as Node)) {
        setDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [dropdownOpen]);

  const filteredHouseholds = useMemo(() => {
    const q = normalizeSearch(householdQuery);
    if (!q) return households;
    return households.filter((h) => {
      const hay = normalizeSearch(
        `phong ${h.soCanHo} tang ${h.tang} ${h.maHGD} ${h.maCanHo} ${h.tenHo ?? ''} ${h.tenChuHo ?? ''} ${h.soDienThoaiChuHo ?? ''}`,
      );
      return hay.includes(q);
    });
  }, [households, householdQuery]);

  const selectedHousehold = useMemo(
    () => households.find((h) => h.maHGD === maHGD) ?? null,
    [households, maHGD],
  );

  function selectHousehold(h: HoDangOOption) {
    setMaHGD(h.maHGD);
    setHouseholdQuery(formatHouseholdLabel(h));
    setDropdownOpen(false);
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const cleanMaHGD = maHGD.trim();
    if (!cleanMaHGD) {
      setError('Vui lòng chọn hộ gia đình gửi xe');
      return;
    }

    const cleanPlate = bienSoXe.trim().replace(/\s+/g, ' ').toUpperCase();
    if (!cleanPlate) {
      setError('Vui lòng nhập biển số xe');
      return;
    }
    if (cleanPlate.length > 20) {
      setError('Biển số xe tối đa 20 ký tự');
      return;
    }
    if (!ngayBatDauGui) {
      setError('Vui lòng chọn ngày bắt đầu gửi');
      return;
    }

    setSubmitting(true);
    try {
      let saved: PhuongTienResponse;
      if (editing) {
        saved = await vehicleService.update(editing.maPhuongTien, {
          maHGD: cleanMaHGD,
          bienSoXe: cleanPlate,
          loaiXe,
          ngayBatDauGui,
        });
        toast.success(`Đã cập nhật phương tiện ${saved.bienSoXe} (${saved.maPhuongTien})`);
      } else {
        saved = await vehicleService.create({
          maHGD: cleanMaHGD,
          bienSoXe: cleanPlate,
          loaiXe,
          ngayBatDauGui,
        });
        toast.success(`Đã đăng ký phương tiện ${saved.bienSoXe} cho phòng ${saved.soCanHo ?? saved.maHGD}`);
      }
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
        className="animate-modal-in w-full max-w-lg max-h-[92vh] flex flex-col rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4] shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">
              {isEdit ? `Chỉnh sửa phương tiện · ${editing?.maPhuongTien}` : 'Đăng ký gửi xe cho hộ gia đình'}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Một biển số xe chỉ được đăng ký đang gửi tại một hộ gia đình ở cùng thời điểm.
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

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-4 py-2.5 text-xs font-medium text-[#BE314F]"
            >
              {error}
            </div>
          )}

          {/* Chọn hộ gia đình (tìm không dấu) */}
          <div ref={pickerRef} className="relative space-y-1.5">
            <label className="block text-xs font-semibold text-[#44403C]">
              Hộ gia đình đang ở <span className="text-[#BE314F]">*</span>
            </label>
            <div className="relative">
              <input
                type="text"
                value={householdQuery}
                onFocus={() => setDropdownOpen(true)}
                onChange={(e) => {
                  setHouseholdQuery(e.target.value);
                  setMaHGD('');
                  setDropdownOpen(true);
                }}
                placeholder="Gõ số phòng, tên chủ hộ (không dấu), mã hộ..."
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 pr-9 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:border-[#0B3B3C] focus:outline-none"
              />
              {householdQuery && (
                <button
                  type="button"
                  onClick={() => {
                    setHouseholdQuery('');
                    setMaHGD('');
                    setDropdownOpen(true);
                  }}
                  aria-label="Xóa lựa chọn hộ"
                  className="absolute inset-y-0 right-2.5 my-auto h-6 w-6 rounded-full text-xs text-[#78716C] hover:bg-[#F2EDE4] hover:text-[#1C1917] cursor-pointer"
                >
                  ✕
                </button>
              )}
            </div>

            {dropdownOpen && (
              <div className="absolute z-20 mt-1 w-full max-h-52 overflow-y-auto rounded-xl border border-[#D8CFC0] bg-white shadow-lg divide-y divide-[#EFEAE0]">
                {filteredHouseholds.length === 0 ? (
                  <div className="px-3.5 py-3 text-xs text-[#78716C]">
                    Không tìm thấy hộ gia đình đang ở phù hợp.
                  </div>
                ) : (
                  filteredHouseholds.map((h) => {
                    const isSelected = h.maHGD === maHGD;
                    return (
                      <button
                        key={h.maHGD}
                        type="button"
                        onClick={() => selectHousehold(h)}
                        className={`w-full text-left px-3.5 py-2.5 text-xs transition-colors cursor-pointer flex items-center justify-between gap-2 ${
                          isSelected ? 'bg-[#EDF2F0] text-[#092E2F]' : 'hover:bg-[#F7F4EC] text-[#1C1917]'
                        }`}
                      >
                        <div>
                          <div className="font-semibold">
                            Phòng {h.soCanHo} <span className="text-[#78716C] font-normal">· Tầng {h.tang}</span>
                          </div>
                          <div className="text-[#57534E] mt-0.5">
                            {h.tenChuHo ?? h.tenHo ?? 'Chưa cập nhật chủ hộ'}
                            {h.soDienThoaiChuHo ? ` · ${h.soDienThoaiChuHo}` : ''}
                          </div>
                        </div>
                        <span className="font-mono text-[11px] font-semibold text-[#0B5A48] bg-[#E6F4EE] border border-[#B3DEC9] rounded-md px-2 py-0.5 shrink-0">
                          {h.maHGD}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            )}

            {selectedHousehold && (
              <p className="text-[11px] text-[#0B5A48]">
                Đã chọn: <strong>Phòng {selectedHousehold.soCanHo}</strong> —{' '}
                {selectedHousehold.tenHo ?? selectedHousehold.tenChuHo ?? selectedHousehold.maHGD}
              </p>
            )}
          </div>

          {/* Loại xe */}
          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#44403C]">
              Loại phương tiện <span className="text-[#BE314F]">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2.5">
              {(['XE_MAY', 'O_TO'] as const).map((type) => {
                const active = loaiXe === type;
                return (
                  <button
                    key={type}
                    type="button"
                    onClick={() => setLoaiXe(type)}
                    className={`rounded-xl border px-3.5 py-2.5 text-sm font-semibold flex items-center justify-center gap-2 cursor-pointer transition-all ${
                      active
                        ? 'border-[#092E2F] bg-[#092E2F] text-[#F4DDA9] shadow-xs'
                        : 'border-[#D8CFC0] bg-white text-[#44403C] hover:bg-[#F2EDE4]'
                    }`}
                  >
                    <span>{LOAI_XE_LABELS[type]}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Biển số xe */}
          <div className="space-y-1.5">
            <label htmlFor="vehicle-plate" className="block text-xs font-semibold text-[#44403C]">
              Biển số xe <span className="text-[#BE314F]">*</span>
            </label>
            <input
              id="vehicle-plate"
              type="text"
              required
              maxLength={20}
              value={bienSoXe}
              onChange={(e) => setBienSoXe(e.target.value)}
              onBlur={() => setBienSoXe((prev) => prev.trim().replace(/\s+/g, ' ').toUpperCase())}
              placeholder={loaiXe === 'O_TO' ? 'VD: 30E-222.33' : 'VD: 29B1-123.45'}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 font-mono text-sm font-semibold uppercase tracking-wider text-[#1C1917] placeholder:font-sans placeholder:font-normal placeholder:normal-case placeholder:tracking-normal placeholder:text-[#8C8478] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>

          {/* Ngày bắt đầu gửi */}
          <div className="space-y-1.5">
            <label htmlFor="vehicle-start-date" className="block text-xs font-semibold text-[#44403C]">
              Ngày bắt đầu gửi <span className="text-[#BE314F]">*</span>
            </label>
            <input
              id="vehicle-start-date"
              type="date"
              required
              value={ngayBatDauGui}
              onChange={(e) => setNgayBatDauGui(e.target.value)}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#E6DFD3]">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-4 py-2 text-xs sm:text-sm font-semibold text-[#44403C] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#092E2F] hover:bg-[#124546] px-5 py-2 text-xs sm:text-sm font-bold text-[#F4DDA9] disabled:opacity-60 cursor-pointer transition-colors"
            >
              {submitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Đăng ký xe'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function VehicleStopModal({
  vehicle,
  onClose,
  onStopped,
}: {
  vehicle: PhuongTienResponse;
  onClose: () => void;
  onStopped: (updated: PhuongTienResponse) => void;
}) {
  const toast = useToast();
  const defaultEndDate = useMemo(() => {
    const today = todayIso();
    return vehicle.ngayBatDauGui > today ? vehicle.ngayBatDauGui : today;
  }, [vehicle.ngayBatDauGui]);

  const [ngayKetThucGui, setNgayKetThucGui] = useState(defaultEndDate);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!ngayKetThucGui) {
      setError('Vui lòng chọn ngày kết thúc gửi');
      return;
    }
    if (ngayKetThucGui < vehicle.ngayBatDauGui) {
      setError('Ngày kết thúc gửi không được nhỏ hơn ngày bắt đầu gửi');
      return;
    }

    setSubmitting(true);
    try {
      const updated = await vehicleService.stop(vehicle.maPhuongTien, { ngayKetThucGui });
      toast.success(`Đã ghi nhận ngừng gửi phương tiện ${updated.bienSoXe}`);
      onStopped(updated);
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
              Ngừng gửi phương tiện · {vehicle.bienSoXe}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Mã {vehicle.maPhuongTien} · {LOAI_XE_LABELS[vehicle.loaiXe]}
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

        <form onSubmit={(e) => void handleSubmit(e)} className="p-6 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-4 py-2.5 text-xs font-medium text-[#BE314F]"
            >
              {error}
            </div>
          )}

          <div className="rounded-xl border border-[#E6DFD3] bg-[#F7F4EC] p-3.5 text-xs space-y-1 text-[#44403C]">
            <div>
              Hộ đăng ký:{' '}
              <strong>
                {vehicle.soCanHo ? `Phòng ${vehicle.soCanHo}` : vehicle.maHGD}
              </strong>{' '}
              ({vehicle.tenChuHo ?? vehicle.tenHo ?? vehicle.maHGD})
            </div>
            <div>
              Ngày bắt đầu gửi: <strong className="font-mono">{formatDate(vehicle.ngayBatDauGui)}</strong>
            </div>
            <div className="text-[11px] text-[#78716C] pt-1">
              Hệ thống không xóa cứng bản ghi để bảo toàn lịch sử gửi xe và đối soát phí.
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="vehicle-stop-date" className="block text-xs font-semibold text-[#44403C]">
              Ngày kết thúc gửi <span className="text-[#BE314F]">*</span>
            </label>
            <input
              id="vehicle-stop-date"
              type="date"
              required
              min={vehicle.ngayBatDauGui}
              value={ngayKetThucGui}
              onChange={(e) => setNgayKetThucGui(e.target.value)}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2.5 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-2.5 border-t border-[#E6DFD3]">
            <button
              type="button"
              disabled={submitting}
              onClick={onClose}
              className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-4 py-2 text-xs sm:text-sm font-semibold text-[#44403C] cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="rounded-xl bg-[#BE314F] hover:bg-[#A62843] px-5 py-2 text-xs sm:text-sm font-bold text-white disabled:opacity-60 cursor-pointer transition-colors"
            >
              {submitting ? 'Đang xử lý...' : 'Xác nhận ngừng gửi'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
