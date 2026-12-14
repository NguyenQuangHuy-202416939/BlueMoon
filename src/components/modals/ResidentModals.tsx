import { useEffect, useState, type FormEvent } from 'react';
import { residentService } from '../../services';
import type {
  BienDongRequest,
  BienDongResponse,
  CanHoResponse,
  LoaiBienDong,
  NhanKhauRequest,
  NhanKhauResponse,
} from '../../types/resident';
import {
  CCCD_REGEX,
  LOAI_BIEN_DONG_BADGES,
  LOAI_BIEN_DONG_LABELS,
  PHONE_REGEX,
} from '../../constants/labels';
import { getErrorMessage } from '../../utils/error';
import { Skeleton } from '../ui/Skeleton';
import { useToast } from '../ui/ToastProvider';

function todayIso(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset();
  const local = new Date(now.getTime() - offset * 60_000);
  return local.toISOString().slice(0, 10);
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

export function ResidentFormModal({
  editing,
  apartments,
  onClose,
  onSaved,
}: {
  editing: NhanKhauResponse | null;
  apartments: CanHoResponse[];
  onClose: () => void;
  onSaved: (saved: NhanKhauResponse) => void;
}) {
  const toast = useToast();
  const isEdit = editing !== null;

  const [hoTen, setHoTen] = useState(editing?.hoTen ?? '');
  const [ngaySinh, setNgaySinh] = useState(editing?.ngaySinh ?? '');
  const [gioiTinh, setGioiTinh] = useState(editing?.gioiTinh ?? 'Nam');
  const [soCCCD, setSoCCCD] = useState(editing?.soCCCD ?? '');
  const [soDienThoai, setSoDienThoai] = useState(editing?.soDienThoai ?? '');
  const [email, setEmail] = useState(editing?.email ?? '');

  // Optional initial apartment assignment when creating
  const [maCanHo, setMaCanHo] = useState('');
  const [quanHeVoiChuHo, setQuanHeVoiChuHo] = useState('Thành viên');
  const [laChuHo, setLaChuHo] = useState(false);
  const [ngayThamGia, setNgayThamGia] = useState(todayIso());
  const [diaChiTruoc, setDiaChiTruoc] = useState('');
  const [lyDoChuyenDen, setLyDoChuyenDen] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const activeApartments = apartments.filter((a) => a.trangThai !== 'NGUNG_SU_DUNG');
  const selectedApartment = activeApartments.find((a) => a.maCanHo === maCanHo) ?? null;
  const apartmentHasHead = Boolean(
    selectedApartment && selectedApartment.maHGD && selectedApartment.soNhanKhau > 0,
  );

  useEffect(() => {
    if (apartmentHasHead && laChuHo) {
      setLaChuHo(false);
      if (quanHeVoiChuHo.trim().toLowerCase() === 'chủ hộ') {
        setQuanHeVoiChuHo('Thành viên');
      }
    }
  }, [apartmentHasHead, laChuHo, quanHeVoiChuHo]);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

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
    if (!ngaySinh || ngaySinh >= todayIso()) {
      setError('Ngày sinh phải là ngày trong quá khứ');
      return;
    }

    const payload: NhanKhauRequest = {
      hoTen: hoTen.trim(),
      ngaySinh,
      gioiTinh,
      soCCCD: trimmedCCCD,
      soDienThoai: trimmedPhone,
      email: email.trim(),
      ...(!isEdit && maCanHo
        ? {
            maCanHo,
            laChuHo: apartmentHasHead ? false : laChuHo,
            quanHeVoiChuHo:
              !apartmentHasHead && laChuHo ? 'Chủ hộ' : quanHeVoiChuHo.trim() || 'Thành viên',
            ngayThamGia: ngayThamGia || todayIso(),
            ...(diaChiTruoc.trim() ? { diaChiTruoc: diaChiTruoc.trim() } : {}),
            ...(lyDoChuyenDen.trim() ? { lyDoChuyenDen: lyDoChuyenDen.trim() } : {}),
          }
        : {}),
    };

    setSubmitting(true);
    try {
      const saved = isEdit
        ? await residentService.update(editing.maCuDan, payload)
        : await residentService.create(payload);
      toast.success(
        isEdit
          ? `Đã cập nhật thông tin cư dân ${saved.hoTen}`
          : `Đã thêm cư dân ${saved.hoTen} (${saved.maCuDan})`,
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
        className="animate-modal-in w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4] shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">
              {isEdit ? `Cập nhật hồ sơ cư dân (${editing.maCuDan})` : 'Thêm nhân khẩu mới'}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              {isEdit
                ? 'Cập nhật thông tin cá nhân; thay đổi nơi ở thực hiện tại chức năng Ghi biến động'
                : 'Có thể xếp thẳng vào căn hộ để hệ thống tự lập hộ & ghi biến động chuyển đến'}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Họ và tên *
              </label>
              <input
                type="text"
                required
                maxLength={100}
                value={hoTen}
                onChange={(e) => setHoTen(e.target.value)}
                placeholder="Nguyễn Văn An"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none focus:ring-2 focus:ring-[#0B3B3C]/15"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  Ngày sinh *
                </label>
                <input
                  type="date"
                  required
                  max={todayIso()}
                  value={ngaySinh}
                  onChange={(e) => setNgaySinh(e.target.value)}
                  className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  Giới tính *
                </label>
                <select
                  value={gioiTinh}
                  onChange={(e) => setGioiTinh(e.target.value)}
                  className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                >
                  <option value="Nam">Nam</option>
                  <option value="Nữ">Nữ</option>
                  <option value="Khác">Khác</option>
                </select>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Số CCCD (12 chữ số)
              </label>
              <input
                type="text"
                maxLength={12}
                value={soCCCD}
                onChange={(e) => setSoCCCD(e.target.value)}
                placeholder="001095012345"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Số điện thoại
              </label>
              <input
                type="text"
                maxLength={15}
                value={soDienThoai}
                onChange={(e) => setSoDienThoai(e.target.value)}
                placeholder="0912345678 hoặc +84..."
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Email</label>
              <input
                type="email"
                maxLength={100}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="cudan@email.com"
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>
          </div>

          {!isEdit && (
            <div className="rounded-xl border border-[#D8CFC0] bg-[#F2EDE4]/55 p-4 space-y-3.5">
              <div>
                <div className="text-xs font-bold uppercase tracking-wider text-[#092E2F]">
                  Xếp vào căn hộ ngay (tùy chọn)
                </div>
                <p className="text-xs text-[#57534E] mt-0.5">
                  Để trống nếu chỉ tạo hồ sơ nhân khẩu trước rồi ghi nhận Chuyển đến sau.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div>
                  <label className="block text-xs font-semibold text-[#44403C] mb-1">Căn hộ</label>
                  <select
                    value={maCanHo}
                    onChange={(e) => setMaCanHo(e.target.value)}
                    className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                  >
                    <option value="">-- Chưa xếp căn hộ --</option>
                    {activeApartments.map((a) => (
                      <option key={a.maCanHo} value={a.maCanHo}>
                        Phòng {a.soCanHo} ({a.maCanHo}) —{' '}
                        {a.maHGD ? `Đang có ${a.soNhanKhau} người` : 'Chưa có hộ'}
                      </option>
                    ))}
                  </select>
                </div>

                {maCanHo && (
                  <div>
                    <label className="block text-xs font-semibold text-[#44403C] mb-1">
                      Ngày tham gia
                    </label>
                    <input
                      type="date"
                      value={ngayThamGia}
                      onChange={(e) => setNgayThamGia(e.target.value)}
                      className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                    />
                  </div>
                )}
              </div>

              {maCanHo && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 items-center">
                    <div>
                      <label className="block text-xs font-semibold text-[#44403C] mb-1">
                        Quan hệ với chủ hộ
                      </label>
                      <input
                        type="text"
                        disabled={!apartmentHasHead && laChuHo}
                        value={!apartmentHasHead && laChuHo ? 'Chủ hộ' : quanHeVoiChuHo}
                        onChange={(e) => setQuanHeVoiChuHo(e.target.value)}
                        placeholder="Vợ / Chồng / Con / Thành viên..."
                        className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 text-sm text-[#1C1917] disabled:bg-[#E6DFD3] focus:border-[#0B3B3C] focus:outline-none"
                      />
                    </div>

                    <label className="flex items-start gap-2.5 pt-4 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={!apartmentHasHead && laChuHo}
                        disabled={apartmentHasHead}
                        onChange={(e) => setLaChuHo(e.target.checked)}
                        className="mt-0.5 h-4 w-4 accent-[#0B3B3C]"
                      />
                      <span className="text-xs text-[#44403C]">
                        Đặt làm <strong>Chủ hộ</strong>
                        {apartmentHasHead && (
                          <span className="block text-[#8F6820] mt-0.5">
                            Hộ đã có chủ hộ ({selectedApartment?.tenChuHo}). Hãy thêm với vai trò
                            thành viên rồi dùng chức năng Đổi chủ hộ.
                          </span>
                        )}
                      </span>
                    </label>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-xs font-semibold text-[#44403C] mb-1">
                        Địa chỉ trước khi chuyển đến
                      </label>
                      <input
                        type="text"
                        value={diaChiTruoc}
                        onChange={(e) => setDiaChiTruoc(e.target.value)}
                        placeholder="VD: Cầu Giấy, Hà Nội"
                        className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-[#44403C] mb-1">
                        Lý do chuyển đến
                      </label>
                      <input
                        type="text"
                        value={lyDoChuyenDen}
                        onChange={(e) => setLyDoChuyenDen(e.target.value)}
                        placeholder="Đăng ký nhân khẩu mới vào căn hộ"
                        className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                      />
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2.5">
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
              {submitting ? 'Đang lưu...' : isEdit ? 'Lưu thay đổi' : 'Thêm cư dân'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function MovementFormModal({
  residents,
  apartments,
  initialResident,
  onClose,
  onRecorded,
}: {
  residents: NhanKhauResponse[];
  apartments: CanHoResponse[];
  initialResident: NhanKhauResponse | null;
  onClose: () => void;
  onRecorded: () => void;
}) {
  const toast = useToast();

  const defaultType: LoaiBienDong = initialResident
    ? initialResident.maCanHo
      ? 'CHUYEN_DI'
      : 'CHUYEN_DEN'
    : 'CHUYEN_DEN';

  const [maCuDan, setMaCuDan] = useState(initialResident?.maCuDan ?? residents[0]?.maCuDan ?? '');
  const [loaiBienDong, setLoaiBienDong] = useState<LoaiBienDong>(defaultType);
  const [ngayBienDong, setNgayBienDong] = useState(todayIso());
  const [maCanHo, setMaCanHo] = useState('');
  const [quanHeVoiChuHo, setQuanHeVoiChuHo] = useState('Thành viên');
  const [diaChiTruoc, setDiaChiTruoc] = useState('');
  const [diaChiSau, setDiaChiSau] = useState('');
  const [noiDung, setNoiDung] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const selectedResident = residents.find((r) => r.maCuDan === maCuDan) ?? null;
  const activeApartments = apartments.filter((a) => a.trangThai !== 'NGUNG_SU_DUNG');
  const targetApartment = activeApartments.find((a) => a.maCanHo === maCanHo) ?? null;
  const targetHasHead = Boolean(
    targetApartment && targetApartment.maHGD && targetApartment.soNhanKhau > 0,
  );

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    if (!maCuDan) {
      setError('Vui lòng chọn cư dân');
      return;
    }
    if (loaiBienDong === 'CHUYEN_DEN' && !maCanHo) {
      setError('Cần chọn mã căn hộ khi ghi nhận Chuyển đến');
      return;
    }
    if (
      loaiBienDong === 'CHUYEN_DEN' &&
      targetHasHead &&
      quanHeVoiChuHo.trim().toLowerCase() === 'chủ hộ'
    ) {
      setError(
        'Hộ đã có chủ hộ. Hãy chuyển đến với vai trò thành viên, sau đó ghi biến động Đổi chủ hộ',
      );
      return;
    }

    const payload: BienDongRequest = {
      maCuDan,
      loaiBienDong,
      ngayBienDong,
      noiDung: noiDung.trim(),
      ...(loaiBienDong === 'CHUYEN_DEN'
        ? {
            maCanHo,
            quanHeVoiChuHo: quanHeVoiChuHo.trim() || 'Thành viên',
            ...(diaChiTruoc.trim() ? { diaChiTruoc: diaChiTruoc.trim() } : {}),
          }
        : {}),
      ...(loaiBienDong === 'CHUYEN_DI' && diaChiSau.trim()
        ? { diaChiSau: diaChiSau.trim() }
        : {}),
    };

    setSubmitting(true);
    try {
      await residentService.recordMovement(payload);
      toast.success(`Đã ghi nhận biến động ${LOAI_BIEN_DONG_LABELS[loaiBienDong]}`);
      onRecorded();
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
            <h3 className="text-base font-bold text-[#092E2F]">Ghi nhận biến động nhân khẩu</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Lưu vết đầy đủ lịch sử cư trú và người BQT xác nhận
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
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">Cư dân *</label>
            <select
              required
              value={maCuDan}
              onChange={(e) => setMaCuDan(e.target.value)}
              className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
            >
              <option value="">-- Chọn cư dân --</option>
              {residents.map((r) => (
                <option key={r.maCuDan} value={r.maCuDan}>
                  {r.hoTen} ({r.maCuDan}) —{' '}
                  {r.soCanHo ? `Phòng ${r.soCanHo}${r.laChuHo ? ' · Chủ hộ' : ''}` : 'Chưa ở căn hộ'}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Loại biến động *
              </label>
              <select
                value={loaiBienDong}
                onChange={(e) => setLoaiBienDong(e.target.value as LoaiBienDong)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              >
                <option value="CHUYEN_DEN">Chuyển đến</option>
                <option value="CHUYEN_DI">Chuyển đi</option>
                <option value="DOI_CHU_HO">Đổi chủ hộ</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                Ngày biến động *
              </label>
              <input
                type="date"
                required
                value={ngayBienDong}
                onChange={(e) => setNgayBienDong(e.target.value)}
                className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
              />
            </div>
          </div>

          {loaiBienDong === 'CHUYEN_DEN' && (
            <>
              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  Căn hộ chuyển đến *
                </label>
                <select
                  required
                  value={maCanHo}
                  onChange={(e) => setMaCanHo(e.target.value)}
                  className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                >
                  <option value="">-- Chọn căn hộ --</option>
                  {activeApartments.map((a) => (
                    <option key={a.maCanHo} value={a.maCanHo}>
                      Phòng {a.soCanHo} ({a.maCanHo}) —{' '}
                      {a.maHGD ? `Chủ hộ: ${a.tenChuHo ?? 'Chưa rõ'} (${a.soNhanKhau} người)` : 'Căn trống'}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                    Quan hệ với chủ hộ
                  </label>
                  <input
                    type="text"
                    value={quanHeVoiChuHo}
                    onChange={(e) => setQuanHeVoiChuHo(e.target.value)}
                    placeholder="Thành viên / Vợ / Con..."
                    className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                  />
                  {targetHasHead && (
                    <p className="text-[11px] text-[#8F6820] mt-1">
                      Hộ đã có chủ hộ — không nhập &quot;Chủ hộ&quot;, hãy chuyển đến làm thành viên
                      rồi Đổi chủ hộ sau.
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                    Địa chỉ trước đó
                  </label>
                  <input
                    type="text"
                    value={diaChiTruoc}
                    onChange={(e) => setDiaChiTruoc(e.target.value)}
                    placeholder="Địa chỉ thường trú cũ..."
                    className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                  />
                </div>
              </div>
            </>
          )}

          {loaiBienDong === 'CHUYEN_DI' && (
            <>
              {selectedResident?.laChuHo && (
                <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3] px-3.5 py-2.5 text-xs text-[#8F6820]">
                  <strong>Lưu ý:</strong> Cư dân này đang là <strong>Chủ hộ</strong> Phòng{' '}
                  {selectedResident.soCanHo}. Nếu trong hộ vẫn còn thành viên khác, vui lòng thực
                  hiện <strong>Đổi chủ hộ</strong> trước khi ghi nhận Chuyển đi.
                </div>
              )}
              <div>
                <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                  Địa chỉ chuyển đến mới
                </label>
                <input
                  type="text"
                  value={diaChiSau}
                  onChange={(e) => setDiaChiSau(e.target.value)}
                  placeholder="Địa chỉ nơi ở mới..."
                  className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                />
              </div>
            </>
          )}

          {loaiBienDong === 'DOI_CHU_HO' && (
            <div className="rounded-xl border border-[#C8DAD4] bg-[#EDF2F0] px-3.5 py-2.5 text-xs text-[#0B3B3C]">
              Cư dân được chọn phải đang cư trú trong căn hộ và sẽ trở thành <strong>Chủ hộ mới</strong>{' '}
              (chủ hộ cũ tự động chuyển thành Thành viên).
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
              Lý do / Nội dung biến động *
            </label>
            <textarea
              required
              rows={3}
              value={noiDung}
              onChange={(e) => setNoiDung(e.target.value)}
              placeholder="Nhập lý do chi tiết..."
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
              {submitting ? 'Đang ghi nhận...' : 'Lưu biến động'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function ResidentHistoryModal({
  resident,
  onClose,
}: {
  resident: NhanKhauResponse;
  onClose: () => void;
}) {
  const [history, setHistory] = useState<BienDongResponse[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    residentService
      .getMovements(resident.maCuDan)
      .then((res) => {
        if (active) setHistory(res);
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
  }, [resident.maCuDan]);

  const latestDeparture = !resident.maCanHo
    ? history.find((item) => item.loaiBienDong === 'CHUYEN_DI')
    : undefined;

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4] shrink-0">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-base font-bold text-[#092E2F]">
                Hồ sơ chi tiết — {resident.hoTen}
              </h3>
              {resident.laChuHo && (
                <span className="rounded-full bg-[#FDF4E3] border border-[#F2D69E] px-2 py-0.5 text-[10px] font-semibold text-[#8F6820]">
                  Chủ hộ
                </span>
              )}
            </div>
            <p className="text-xs font-mono text-[#57534E] mt-0.5">
              {resident.maCuDan}
              {resident.soCanHo
                ? ` · Đang cư trú tại Phòng ${resident.soCanHo}`
                : ' · Hiện không cư trú'}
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

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Personal Info Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <DetailBox label="Ngày sinh" value={formatDate(resident.ngaySinh)} mono />
            <DetailBox label="Giới tính" value={resident.gioiTinh} />
            <DetailBox label="Số CCCD" value={resident.soCCCD || 'Chưa cập nhật'} mono />
            <DetailBox label="Số điện thoại" value={resident.soDienThoai || 'Chưa cập nhật'} mono />
            <DetailBox label="Email" value={resident.email || 'Chưa cập nhật'} />
            <DetailBox
              label="Nơi ở hiện tại"
              value={
                resident.soCanHo
                  ? `Phòng ${resident.soCanHo} (${resident.quanHeVoiChuHo || 'Thành viên'})`
                  : 'Không cư trú'
              }
            />
          </div>

          {latestDeparture && (
            <div className="rounded-xl border border-[#F1C4CC] bg-[#FBECEF]/70 p-4 space-y-1.5 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-bold text-[#BE314F] uppercase tracking-wider text-[11px]">
                  Thông tin chuyển đi gần nhất
                </span>
                <span className="font-mono text-[#57534E]">
                  Ngày rời: {formatDate(latestDeparture.ngayBienDong)}
                </span>
              </div>
              <div className="text-sm text-[#1C1917]">
                <span className="font-bold text-[#BE314F]">Nguyên nhân: </span>
                {latestDeparture.noiDung}
              </div>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-[#57534E]">
                {latestDeparture.diaChiTruoc && (
                  <span>
                    <strong className="text-[#44403C]">Rời từ:</strong> {latestDeparture.diaChiTruoc}
                  </span>
                )}
                {latestDeparture.diaChiSau && (
                  <span>
                    <strong className="text-[#44403C]">Chuyển đến:</strong> {latestDeparture.diaChiSau}
                  </span>
                )}
              </div>
            </div>
          )}

          <div className="space-y-2.5">
            <h4 className="text-sm font-bold text-[#092E2F]">
              Lịch sử biến động nhân khẩu ({history.length})
            </h4>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-16 w-full rounded-xl" />
                <Skeleton className="h-16 w-full rounded-xl" />
              </div>
            ) : error ? (
              <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-4 py-3 text-sm text-[#BE314F]">
                {error}
              </div>
            ) : history.length === 0 ? (
              <p className="text-center text-sm text-[#78716C] py-6 rounded-xl border border-dashed border-[#D8CFC0]">
                Chưa có lịch sử biến động nào cho cư dân này.
              </p>
            ) : (
              <div className="space-y-3">
                {history.map((bd) => (
                  <div
                    key={bd.maBienDong}
                    className="rounded-xl border border-[#D8CFC0] bg-white p-4 space-y-2"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span
                        className={`inline-flex rounded-full border px-2.5 py-0.5 text-xs font-medium ${
                          LOAI_BIEN_DONG_BADGES[bd.loaiBienDong] ??
                          'bg-[#F2EDE4] text-[#44403C] border-[#D8CFC0]'
                        }`}
                      >
                        {LOAI_BIEN_DONG_LABELS[bd.loaiBienDong] ?? bd.loaiBienDong}
                      </span>
                      <span className="font-mono text-xs text-[#57534E]">
                        Ngày: {formatDate(bd.ngayBienDong)} · Cán bộ: {bd.nguoiGhiNhan}
                      </span>
                    </div>
                    <p className="text-sm text-[#1C1917] leading-relaxed">
                      <span className="font-semibold text-[#0B3B3C]">Nguyên nhân: </span>
                      {bd.noiDung}
                    </p>
                    {(bd.diaChiTruoc || bd.diaChiSau) && (
                      <div className="text-xs text-[#57534E] flex flex-wrap gap-x-5 gap-y-1 pt-1 border-t border-[#E5E0D8]">
                        {bd.diaChiTruoc && (
                          <span>
                            <strong className="text-[#44403C]">Địa chỉ trước:</strong> {bd.diaChiTruoc}
                          </span>
                        )}
                        {bd.diaChiSau && (
                          <span>
                            <strong className="text-[#44403C]">Địa chỉ sau:</strong> {bd.diaChiSau}
                          </span>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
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

function DetailBox({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="rounded-xl bg-[#F2EDE4]/70 border border-[#E2DACB] p-3">
      <div className="text-[11px] font-semibold uppercase tracking-wider text-[#78716C]">
        {label}
      </div>
      <div
        className={`mt-1 text-xs font-semibold text-[#1C1917] truncate ${mono ? 'font-mono' : ''}`}
        title={value}
      >
        {value}
      </div>
    </div>
  );
}
