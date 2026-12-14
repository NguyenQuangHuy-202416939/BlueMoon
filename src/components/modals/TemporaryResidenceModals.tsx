import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { temporaryResidenceService } from '../../services';
import type {
  CanHoResponse,
  LoaiKhaiBao,
  NhanKhauResponse,
  TamTruTamVangRequest,
  TamTruTamVangResponse,
} from '../../types/resident';
import {
  CCCD_REGEX,
  LOAI_KHAI_BAO_LABELS,
  PHONE_REGEX,
  TRANG_THAI_CAN_HO_BADGES,
  TRANG_THAI_CAN_HO_LABELS,
  TRANG_THAI_KHAI_BAO_LABELS,
} from '../../constants/labels';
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

export function CreateTemporaryResidenceModal({
  residents,
  apartments,
  onClose,
  onCreated,
}: {
  residents: NhanKhauResponse[];
  apartments: CanHoResponse[];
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
  const [selectedMaCanHo, setSelectedMaCanHo] = useState('');
  const [roomQuery, setRoomQuery] = useState('');
  const [roomDropdownOpen, setRoomDropdownOpen] = useState(false);
  const [highlightedIdx, setHighlightedIdx] = useState(0);
  const roomPickerRef = useRef<HTMLDivElement>(null);
  const [lyDo, setLyDo] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const useNewPersonForm = loaiKhaiBao === 'TAM_TRU' && isNewPerson;

  const selectedApartment = useMemo(
    () => apartments.find((a) => a.maCanHo === selectedMaCanHo) ?? null,
    [apartments, selectedMaCanHo],
  );

  const filteredApartments = useMemo(() => {
    const q = normalizeSearch(roomQuery);
    if (!q) return apartments;
    return apartments.filter((a) => {
      const hay = normalizeSearch(
        `phong ${a.soCanHo} ${a.maCanHo} tang ${a.tang} ${a.tenChuHo ?? ''} ${a.loaiCanHo ?? ''} ${
          TRANG_THAI_CAN_HO_LABELS[a.trangThai]
        }`,
      );
      return hay.includes(q);
    });
  }, [apartments, roomQuery]);

  const selectableFiltered = useMemo(
    () => filteredApartments.filter((a) => a.trangThai !== 'NGUNG_SU_DUNG'),
    [filteredApartments],
  );

  useEffect(() => {
    if (!roomDropdownOpen) return;
    function handleOutside(e: MouseEvent) {
      if (roomPickerRef.current && !roomPickerRef.current.contains(e.target as Node)) {
        setRoomDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, [roomDropdownOpen]);

  function selectApartment(apt: CanHoResponse) {
    if (apt.trangThai === 'NGUNG_SU_DUNG') return;
    const formatted = `Phòng ${apt.soCanHo} (${apt.maCanHo})`;
    setSelectedMaCanHo(apt.maCanHo);
    setRoomQuery(formatted);
    setDiaChiLienQuan(formatted);
    setRoomDropdownOpen(false);
  }

  function clearSelectedApartment() {
    setSelectedMaCanHo('');
    setRoomQuery('');
    setDiaChiLienQuan('');
    setHighlightedIdx(0);
    setRoomDropdownOpen(true);
  }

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

    const finalAddress =
      loaiKhaiBao === 'TAM_TRU' ? (diaChiLienQuan || roomQuery).trim() : diaChiLienQuan.trim();

    if (!finalAddress) {
      setError(
        loaiKhaiBao === 'TAM_TRU'
          ? 'Vui lòng chọn hoặc nhập phòng tạm trú liên quan'
          : 'Vui lòng nhập địa chỉ nơi đến tạm vắng',
      );
      return;
    }

    let resolvedMaCanHo = loaiKhaiBao === 'TAM_TRU' ? selectedMaCanHo : '';
    if (loaiKhaiBao === 'TAM_TRU' && !resolvedMaCanHo) {
      const normalized = normalizeSearch(finalAddress);
      const exactMatch = apartments.find(
        (a) =>
          a.trangThai !== 'NGUNG_SU_DUNG' &&
          (normalizeSearch(a.maCanHo) === normalized ||
            normalizeSearch(a.soCanHo) === normalized ||
            normalizeSearch(`phong ${a.soCanHo}`) === normalized),
      );
      if (exactMatch) {
        resolvedMaCanHo = exactMatch.maCanHo;
      }
    }

    const payload: TamTruTamVangRequest = {
      loaiKhaiBao,
      ngayBatDau,
      ngayKetThuc,
      diaChiLienQuan: finalAddress,
      lyDo: lyDo.trim(),
      ...(resolvedMaCanHo ? { maCanHo: resolvedMaCanHo } : {}),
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
                  if (val === 'TAM_VANG') {
                    setIsNewPerson(false);
                    setSelectedMaCanHo('');
                    setRoomQuery('');
                    setRoomDropdownOpen(false);
                    setDiaChiLienQuan('');
                  } else {
                    setDiaChiLienQuan('');
                    setRoomQuery('');
                    setSelectedMaCanHo('');
                  }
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

            {loaiKhaiBao === 'TAM_TRU' ? (
              <div ref={roomPickerRef} className="relative">
                <div className="relative flex items-center">
                  <svg
                    className="pointer-events-none absolute left-3 h-4 w-4 text-[#78716C]"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z"
                    />
                  </svg>
                  <input
                    type="text"
                    required
                    value={roomQuery}
                    onFocus={() => {
                      setRoomDropdownOpen(true);
                      setHighlightedIdx(0);
                    }}
                    onChange={(e) => {
                      const val = e.target.value;
                      setRoomQuery(val);
                      setDiaChiLienQuan(val);
                      setSelectedMaCanHo('');
                      setRoomDropdownOpen(true);
                      setHighlightedIdx(0);
                    }}
                    onKeyDown={(e) => {
                      if (!roomDropdownOpen) return;
                      if (e.key === 'ArrowDown') {
                        e.preventDefault();
                        setHighlightedIdx((prev) =>
                          selectableFiltered.length === 0
                            ? 0
                            : (prev + 1) % selectableFiltered.length,
                        );
                      } else if (e.key === 'ArrowUp') {
                        e.preventDefault();
                        setHighlightedIdx((prev) =>
                          selectableFiltered.length === 0
                            ? 0
                            : (prev - 1 + selectableFiltered.length) % selectableFiltered.length,
                        );
                      } else if (e.key === 'Enter' && selectableFiltered[highlightedIdx]) {
                        e.preventDefault();
                        selectApartment(selectableFiltered[highlightedIdx]);
                      } else if (e.key === 'Escape') {
                        setRoomDropdownOpen(false);
                      }
                    }}
                    placeholder="Gõ số phòng, mã căn, tầng hoặc tên chủ hộ để lọc (VD: 501, 2002)..."
                    className="w-full rounded-xl border border-[#D8CFC0] bg-white pl-9 pr-9 py-2 text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
                  />
                  {roomQuery && (
                    <button
                      type="button"
                      onClick={clearSelectedApartment}
                      aria-label="Xóa phòng đã chọn"
                      className="absolute right-2.5 h-6 w-6 rounded-md text-[#78716C] hover:bg-[#F2EDE4] hover:text-[#092E2F] flex items-center justify-center cursor-pointer text-xs"
                    >
                      ✕
                    </button>
                  )}
                </div>

                {roomDropdownOpen && (
                  <div className="absolute z-30 mt-1.5 w-full rounded-xl border border-[#D8CFC0] bg-white shadow-lg overflow-hidden">
                    <div className="px-3 py-1.5 bg-[#F2EDE4] border-b border-[#E2DACB] flex items-center justify-between text-[11px] text-[#57534E]">
                      <span>Chọn căn hộ tạm trú ({filteredApartments.length} kết quả)</span>
                      <span className="font-mono text-[10px]">↑↓ chọn · Enter xác nhận</span>
                    </div>
                    <div className="max-h-52 overflow-y-auto divide-y divide-[#EFE9DC]">
                      {filteredApartments.length === 0 ? (
                        <div className="px-3.5 py-4 text-xs text-[#78716C] text-center">
                          Không tìm thấy căn hộ khớp &ldquo;{roomQuery}&rdquo;. Bạn vẫn có thể nhập
                          địa chỉ thủ công.
                        </div>
                      ) : (
                        filteredApartments.map((apt) => {
                          const disabled = apt.trangThai === 'NGUNG_SU_DUNG';
                          const isSelected = apt.maCanHo === selectedMaCanHo;
                          const selectableIdx = selectableFiltered.findIndex(
                            (x) => x.maCanHo === apt.maCanHo,
                          );
                          const isHighlighted = !disabled && selectableIdx === highlightedIdx;
                          return (
                            <button
                              key={apt.maCanHo}
                              type="button"
                              disabled={disabled}
                              onMouseEnter={() => {
                                if (!disabled && selectableIdx >= 0) {
                                  setHighlightedIdx(selectableIdx);
                                }
                              }}
                              onClick={() => selectApartment(apt)}
                              className={`w-full text-left px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs transition-colors ${
                                disabled
                                  ? 'bg-[#F8F6F2] text-[#A8A29E] cursor-not-allowed'
                                  : isSelected
                                    ? 'bg-[#E6F4EE] text-[#092E2F] cursor-pointer'
                                    : isHighlighted
                                      ? 'bg-[#F2EDE4] text-[#092E2F] cursor-pointer'
                                      : 'bg-white hover:bg-[#F7F3EC] text-[#1C1917] cursor-pointer'
                              }`}
                            >
                              <div className="min-w-0">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-[#092E2F]">
                                    Phòng {apt.soCanHo}
                                  </span>
                                  <span className="font-mono text-[11px] text-[#78716C]">
                                    ({apt.maCanHo} · Tầng {apt.tang})
                                  </span>
                                </div>
                                <div className="text-[11px] text-[#57534E] truncate mt-0.5">
                                  {apt.tenChuHo
                                    ? `Chủ hộ: ${apt.tenChuHo} (${apt.soNhanKhau} người)`
                                    : apt.trangThai === 'TRONG'
                                      ? 'Căn hộ đang trống · sẽ tự chuyển sang Đang ở'
                                      : apt.loaiCanHo || 'Chưa có hộ đăng ký'}
                                </div>
                              </div>
                              <span
                                className={`inline-flex shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                                  TRANG_THAI_CAN_HO_BADGES[apt.trangThai]
                                }`}
                              >
                                {TRANG_THAI_CAN_HO_LABELS[apt.trangThai]}
                              </span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}

                {selectedApartment && (
                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-[11px] text-[#0B5A48] bg-[#E6F4EE]/70 border border-[#B3DEC9] rounded-lg px-2.5 py-1.5">
                    <span className="font-semibold">
                      Đã chọn Phòng {selectedApartment.soCanHo} ({selectedApartment.maCanHo})
                    </span>
                    {selectedApartment.trangThai === 'TRONG' && (
                      <span className="text-[#092E2F]">
                        · Trạng thái căn hộ sẽ tự động cập nhật từ <strong>Trống</strong> sang{' '}
                        <strong>Đang ở</strong>
                      </span>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <input
                type="text"
                required
                value={diaChiLienQuan}
                onChange={(e) => setDiaChiLienQuan(e.target.value)}
                placeholder="VD: Quận 1, TP. Hồ Chí Minh"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            )}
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
  const isCancelled = record.trangThai === 'DA_HUY';
  const targetStatus = isCancelled ? 'HIEU_LUC' : 'DA_HUY';
  const restoredPreviewStatus = record.ngayKetThuc < todayIso() ? 'HET_HAN' : 'HIEU_LUC';
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const updated = await temporaryResidenceService.updateStatus(record.maKhaiBao, {
        trangThai: targetStatus,
      });
      if (updated.trangThai === 'DA_HUY') {
        toast.success(`Đã hủy phiếu #${record.maKhaiBao}`);
      } else if (isCancelled && updated.trangThai === 'HET_HAN') {
        toast.success(
          `Đã khôi phục phiếu #${record.maKhaiBao} — trạng thái hiện tại: Hết hạn (đã quá ngày ${formatDate(updated.ngayKetThuc)}, dùng "Sửa hạn" nếu cần gia hạn)`,
        );
      } else {
        toast.success(
          `Đã khôi phục phiếu #${record.maKhaiBao} sang trạng thái ${TRANG_THAI_KHAI_BAO_LABELS[updated.trangThai]}`,
        );
      }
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
              {isCancelled
                ? `Khôi phục phiếu #${record.maKhaiBao}`
                : `Hủy phiếu #${record.maKhaiBao}`}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {record.hoTen} ({LOAI_KHAI_BAO_LABELS[record.loaiKhaiBao]}) · Hạn{' '}
              {formatDate(record.ngayKetThuc)}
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

          {isCancelled ? (
            <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3] px-4 py-3 text-xs text-[#8F6820] space-y-1.5">
              <p>
                Phiếu đang ở trạng thái <strong>Đã hủy</strong>. Sau khi khôi phục, hệ thống sẽ tự
                tính trạng thái theo ngày kết thúc{' '}
                <strong className="font-mono">{formatDate(record.ngayKetThuc)}</strong>:
              </p>
              <p>
                → Trạng thái sau khôi phục sẽ là{' '}
                <strong>{TRANG_THAI_KHAI_BAO_LABELS[restoredPreviewStatus]}</strong>.
                {restoredPreviewStatus === 'HET_HAN'
                  ? ' Nếu muốn chuyển sang Hiệu lực, hãy bấm "Sửa hạn" sau khi khôi phục để gia hạn ngày kết thúc.'
                  : ''}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-[#F1C4CC] bg-[#FBECEF] px-4 py-3 text-xs text-[#BE314F] space-y-1.5">
              <p>
                Xác nhận chuyển phiếu <strong>#{record.maKhaiBao}</strong> sang trạng thái{' '}
                <strong>Đã hủy</strong> (dùng khi lập nhầm hoặc hủy khai báo)?
              </p>
              <p className="text-[#57534E]">
                Lưu ý: Trạng thái <em>Hiệu lực / Hết hạn</em> tự tính theo ngày kết thúc; nếu chỉ
                muốn thay đổi thời hạn, hãy dùng nút <strong>Sửa hạn</strong>.
              </p>
            </div>
          )}

          <div className="pt-1 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-60 cursor-pointer ${
                isCancelled
                  ? 'bg-[#0B3B3C] hover:bg-[#124E4F]'
                  : 'bg-[#BE314F] hover:bg-[#A32641]'
              }`}
            >
              {submitting ? 'Đang lưu...' : isCancelled ? 'Khôi phục phiếu' : 'Xác nhận hủy'}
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

  const previewStatus = ngayKetThuc && ngayKetThuc < todayIso() ? 'HET_HAN' : 'HIEU_LUC';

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
      toast.success(
        `Đã cập nhật ngày kết thúc phiếu #${record.maKhaiBao} → ${TRANG_THAI_KHAI_BAO_LABELS[updated.trangThai]}`,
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
              Sửa ngày kết thúc phiếu #{record.maKhaiBao}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {record.hoTen} ({LOAI_KHAI_BAO_LABELS[record.loaiKhaiBao]}) · Từ{' '}
              {formatDate(record.ngayBatDau)}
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
            <p className="mt-1.5 text-[11px] text-[#57534E]">
              Trạng thái tự động tính theo ngày kết thúc mới:{' '}
              <strong
                className={
                  previewStatus === 'HIEU_LUC' ? 'text-[#0B5A48]' : 'text-[#8F6820]'
                }
              >
                {TRANG_THAI_KHAI_BAO_LABELS[previewStatus]}
              </strong>
              .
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
