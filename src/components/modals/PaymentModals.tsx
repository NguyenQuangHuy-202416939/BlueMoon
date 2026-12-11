import { useEffect, useState, type FormEvent } from 'react';
import { paymentService } from '../../services';
import type {
  DebtDetailResponse,
  DongGopItem,
  HinhThucThanhToan,
  PaymentPreviewResponse,
  PaymentResponse,
} from '../../types/fee';
import { HINH_THUC_TT_LABELS, TRANG_THAI_HO_LABELS } from '../../constants/labels';
import { getBlobErrorMessage, getErrorMessage } from '../../utils/error';
import { formatDate, formatDateTime, formatVnd } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';

function parseIntegerAmount(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const num = Number(trimmed);
  if (!Number.isFinite(num) || num < 0 || !Number.isInteger(num)) {
    return null;
  }
  return num;
}

export function HouseholdDebtCollectModal({
  maHGD,
  canCollect,
  onClose,
  onCollected,
}: {
  maHGD: string;
  canCollect: boolean;
  onClose: () => void;
  onCollected: (receipt: PaymentResponse) => void;
}) {
  const toast = useToast();
  const [detail, setDetail] = useState<DebtDetailResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [soTienPhiInput, setSoTienPhiInput] = useState('');
  const [contributions, setContributions] = useState<Record<string, string>>({});
  const [hinhThucTT, setHinhThucTT] = useState<HinhThucThanhToan>('CHUYEN_KHOAN');
  const [ghiChu, setGhiChu] = useState('');

  const [preview, setPreview] = useState<PaymentPreviewResponse | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [receipt, setReceipt] = useState<PaymentResponse | null>(null);
  const [pdfBusy, setPdfBusy] = useState<'open' | 'download' | null>(null);

  async function handleReceiptPdf(mode: 'open' | 'download') {
    if (!receipt || pdfBusy) return;
    setPdfBusy(mode);
    try {
      if (mode === 'open') {
        await paymentService.openReceiptPdf(receipt.maTT);
      } else {
        await paymentService.downloadReceiptPdf(receipt.maTT);
        toast.success(`Đã tải phiếu thu PDF (${receipt.maTT})`);
      }
    } catch (err) {
      toast.error(await getBlobErrorMessage(err, 'Không thể tải phiếu thu PDF, vui lòng thử lại'));
    } finally {
      setPdfBusy(null);
    }
  }

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    paymentService
      .getHouseholdDebt(maHGD)
      .then((res) => {
        if (!active) return;
        setDetail(res);
        setSoTienPhiInput(res.tongNo > 0 ? String(Math.round(res.tongNo)) : '0');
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
  }, [maHGD, toast]);

  useEffect(() => {
    setPreview(null);
  }, [soTienPhiInput]);

  async function handlePreview() {
    setError(null);
    const amount = parseIntegerAmount(soTienPhiInput);
    if (amount === null || amount <= 0) {
      setError('Số tiền xem trước gạch nợ phải là số nguyên đồng lớn hơn 0');
      return;
    }
    setLoadingPreview(true);
    try {
      const res = await paymentService.preview({ maHGD, soTienPhi: amount });
      setPreview(res);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!detail) return;
    setError(null);

    const soTienPhi = parseIntegerAmount(soTienPhiInput);
    if (soTienPhi === null) {
      setError('Số tiền phí phải là số nguyên đồng không âm');
      return;
    }

    const dongGop: DongGopItem[] = [];
    for (const q of detail.quyDangMo) {
      const raw = contributions[q.maDT] ?? '';
      if (!raw.trim()) continue;
      const amt = parseIntegerAmount(raw);
      if (amt === null || amt <= 0) {
        setError(`Số tiền đóng góp cho "${q.tenDotThu}" phải là số nguyên đồng lớn hơn 0`);
        return;
      }
      dongGop.push({ maDT: q.maDT, soTien: amt });
    }

    const tongGop = dongGop.reduce((sum, item) => sum + item.soTien, 0);
    if (soTienPhi + tongGop <= 0) {
      setError('Tổng số tiền thu (phí + đóng góp) phải lớn hơn 0');
      return;
    }

    setSubmitting(true);
    try {
      const created = await paymentService.collect({
        maHGD,
        soTienPhi,
        dongGop,
        hinhThucTT,
        ghiChu: ghiChu.trim() || undefined,
      });
      setReceipt(created);
      toast.success(`Đã lập phiếu thu ${created.maTT} (${formatVnd(created.soTien)})`);
      onCollected(created);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  }

  const tongDongGopPreview = Object.values(contributions).reduce((sum, val) => {
    const parsed = parseIntegerAmount(val);
    return sum + (parsed && parsed > 0 ? parsed : 0);
  }, 0);
  const soTienPhiNum = parseIntegerAmount(soTienPhiInput) ?? 0;

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-3xl max-h-[92vh] flex flex-col rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4] shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">
              {receipt
                ? `Biên nhận thanh toán · ${receipt.maTT}`
                : canCollect
                  ? `Công nợ & Thu tiền hộ ${maHGD}`
                  : `Chi tiết công nợ hộ ${maHGD}`}
            </h3>
            {detail && (
              <p className="text-xs text-[#57534E] mt-0.5">
                Phòng {detail.ho.soCanHo} · {detail.ho.tenHo} · Chủ hộ:{' '}
                {detail.ho.tenChuHo ?? '—'}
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
              <div className="h-24 rounded-xl bg-[#E6DFD3]/70 animate-pulse" />
              <div className="h-44 rounded-xl bg-[#E6DFD3]/70 animate-pulse" />
            </div>
          ) : receipt ? (
            <div className="space-y-5">
              <div className="rounded-2xl border border-[#B3DEC9] bg-[#E6F4EE] p-5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="text-xs font-semibold uppercase tracking-wider text-[#0B5A48]">
                      Thu tiền thành công
                    </div>
                    <div className="mt-0.5 font-mono text-xl font-bold text-[#092E2F]">
                      {receipt.maTT}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-xs text-[#57534E]">Tổng tiền đã thu</div>
                    <div className="font-mono text-2xl font-bold text-[#0B5A48]">
                      {formatVnd(receipt.soTien)}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2 border-t border-[#B3DEC9] text-xs">
                  <div>
                    <span className="text-[#57534E]">Thời gian nộp</span>
                    <div className="font-mono font-semibold text-[#1C1917] mt-0.5">
                      {formatDateTime(receipt.ngayNop)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#57534E]">Hình thức</span>
                    <div className="font-semibold text-[#1C1917] mt-0.5">
                      {HINH_THUC_TT_LABELS[receipt.hinhThucTT] ?? receipt.hinhThucTT}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#57534E]">Trừ phí / Góp quỹ</span>
                    <div className="font-mono font-semibold text-[#1C1917] mt-0.5">
                      {formatVnd(receipt.soTienPhi)} / {formatVnd(receipt.tongDongGop)}
                    </div>
                  </div>
                  <div>
                    <span className="text-[#57534E]">Nợ phí còn lại</span>
                    <div className="font-mono font-bold text-[#092E2F] mt-0.5">
                      {formatVnd(receipt.noConLaiSauThu)}
                    </div>
                  </div>
                </div>
              </div>

              {receipt.cacDong.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B3B3C]">
                    Chi tiết gạch nợ phí bắt buộc
                  </h4>
                  <div className="rounded-xl border border-[#D8CFC0] overflow-hidden">
                    <table className="w-full divide-y divide-[#E2DACB] text-xs">
                      <thead className="bg-[#113C3D] text-left text-[11px] uppercase text-[#F3EFE6]">
                        <tr>
                          <th className="px-3.5 py-2.5">Kỳ / Khoản</th>
                          <th className="px-3 py-2.5 text-right">Nợ trước</th>
                          <th className="px-3 py-2.5 text-right">Đã gạch</th>
                          <th className="px-3 py-2.5 text-right">Còn sau thu</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DEC9]">
                        {receipt.cacDong.map((line) => (
                          <tr key={line.maKPT} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                            <td className="px-3.5 py-2">
                              <div className="font-semibold text-[#1C1917]">
                                {line.tenKhoan} ({line.kyThu})
                              </div>
                              <div className="text-[#57534E]">{line.moTa}</div>
                            </td>
                            <td className="px-3 py-2 text-right font-mono">
                              {formatVnd(line.conNoTruoc)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono font-semibold text-[#0B5A48]">
                              {formatVnd(line.soTienGach)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono">
                              {formatVnd(line.conNoSau)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}

              {receipt.dongGop.length > 0 && (
                <div className="space-y-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#8F6820]">
                    Khoản đóng góp tự nguyện
                  </h4>
                  <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3] divide-y divide-[#F2D69E]/60">
                    {receipt.dongGop.map((dg) => (
                      <div
                        key={dg.maDT}
                        className="px-4 py-2.5 flex items-center justify-between text-xs"
                      >
                        <span className="font-medium text-[#1C1917]">
                          {dg.tenDotThu} ({dg.maDT})
                        </span>
                        <span className="font-mono font-bold text-[#8F6820]">
                          {formatVnd(dg.soTien)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="pt-2 flex flex-wrap justify-end gap-2.5">
                <button
                  type="button"
                  disabled={pdfBusy !== null}
                  onClick={() => void handleReceiptPdf('open')}
                  className="rounded-xl border border-[#C9A25B] bg-[#FDF4E3] px-4 py-2 text-sm font-semibold text-[#092E2F] hover:bg-[#C9A25B] disabled:opacity-60 cursor-pointer transition-colors"
                >
                  {pdfBusy === 'open' ? 'Đang mở PDF...' : 'Xem / In phiếu thu PDF'}
                </button>
                <button
                  type="button"
                  disabled={pdfBusy !== null}
                  onClick={() => void handleReceiptPdf('download')}
                  className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] disabled:opacity-60 cursor-pointer transition-colors"
                >
                  {pdfBusy === 'download' ? 'Đang tải...' : 'Tải PDF'}
                </button>
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-xl bg-[#0B3B3C] px-5 py-2 text-sm font-semibold text-white hover:bg-[#124E4F] cursor-pointer"
                >
                  Hoàn tất
                </button>
              </div>
            </div>
          ) : detail ? (
            <>
              {error && (
                <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-3.5 py-2.5 text-sm text-[#BE314F]">
                  {error}
                </div>
              )}

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-xl border border-[#D8CFC0] bg-white p-3">
                  <div className="text-[11px] text-[#78716C]">Căn hộ / Diện tích</div>
                  <div className="mt-1 font-mono text-xs font-semibold text-[#1C1917]">
                    {detail.ho.soCanHo} · {detail.ho.dienTich} m²
                  </div>
                </div>
                <div className="rounded-xl border border-[#D8CFC0] bg-white p-3">
                  <div className="text-[11px] text-[#78716C]">Trạng thái hộ</div>
                  <div className="mt-1 text-xs font-semibold text-[#0B3B3C]">
                    {TRANG_THAI_HO_LABELS[detail.ho.trangThai] ?? detail.ho.trangThai}
                  </div>
                </div>
                <div className="rounded-xl border border-[#D8CFC0] bg-white p-3">
                  <div className="text-[11px] text-[#78716C]">Số điện thoại</div>
                  <div className="mt-1 font-mono text-xs font-semibold text-[#1C1917]">
                    {detail.ho.soDienThoaiChuHo || '—'}
                  </div>
                </div>
                <div
                  className={`rounded-xl border p-3 ${
                    detail.tongNo > 0
                      ? 'border-[#F1C4CC] bg-[#FBECEF]'
                      : 'border-[#B3DEC9] bg-[#E6F4EE]'
                  }`}
                >
                  <div
                    className={`text-[11px] ${
                      detail.tongNo > 0 ? 'text-[#BE314F]' : 'text-[#0B5A48]'
                    }`}
                  >
                    Tổng nợ phí bắt buộc
                  </div>
                  <div
                    className={`mt-1 font-mono text-sm font-bold ${
                      detail.tongNo > 0 ? 'text-[#BE314F]' : 'text-[#0B5A48]'
                    }`}
                  >
                    {formatVnd(detail.tongNo)}
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#0B3B3C]">
                    Các khoản phí còn nợ ({detail.cacDong.length})
                  </h4>
                  <span className="text-[11px] text-[#78716C]">
                    Ưu tiên kỳ cũ trước · Thứ tự: Dịch vụ → Quản lý → Xe máy → Ô tô → Điện → Nước → Internet
                  </span>
                </div>

                {detail.cacDong.length === 0 ? (
                  <div className="rounded-xl border border-[#B3DEC9] bg-[#E6F4EE]/70 px-4 py-3 text-xs text-[#0B5A48]">
                    Hộ gia đình hiện không còn khoản phí bắt buộc nào tồn đọng.
                  </div>
                ) : (
                  <div className="rounded-xl border border-[#D8CFC0] overflow-hidden">
                    <table className="w-full divide-y divide-[#E2DACB] text-xs">
                      <thead className="bg-[#113C3D] text-left text-[11px] uppercase text-[#F3EFE6]">
                        <tr>
                          <th className="px-3.5 py-2.5">Kỳ</th>
                          <th className="px-3 py-2.5">Khoản thu</th>
                          <th className="px-3 py-2.5 text-right">Phải thu</th>
                          <th className="px-3 py-2.5 text-right">Đã nộp</th>
                          <th className="px-3 py-2.5 text-right">Còn nợ</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#E5DEC9]">
                        {detail.cacDong.map((line) => (
                          <tr key={line.maKPT} className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6]">
                            <td className="px-3.5 py-2 font-mono text-[#0B3B3C] whitespace-nowrap">
                              {line.kyThu}
                            </td>
                            <td className="px-3 py-2">
                              <div className="font-semibold text-[#1C1917]">{line.tenKhoan}</div>
                              <div className="text-[#57534E]">{line.moTa}</div>
                            </td>
                            <td className="px-3 py-2 text-right font-mono">
                              {formatVnd(line.thanhTien)}
                            </td>
                            <td className="px-3 py-2 text-right font-mono text-[#0B5A48]">
                              {formatVnd(line.daThanhToan)}
                            </td>
                            <td className="px-3.5 py-2 text-right font-mono font-bold text-[#BE314F]">
                              {formatVnd(line.conNo)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              {canCollect && (
                <form
                  onSubmit={handleSubmit}
                  className="rounded-2xl border border-[#D8CFC0] bg-[#F2EDE4]/65 p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="text-sm font-bold text-[#092E2F]">Lập phiếu thu tiền</h4>
                    <div className="flex flex-wrap items-center gap-1.5">
                      {detail.tongNo > 0 && (
                        <button
                          type="button"
                          onClick={() => setSoTienPhiInput(String(Math.round(detail.tongNo)))}
                          className="rounded-full border border-[#0B3B3C]/30 bg-white px-2.5 py-1 text-[11px] font-medium text-[#0B3B3C] hover:bg-[#EDF2F0] cursor-pointer"
                        >
                          Đóng đủ nợ ({formatVnd(detail.tongNo)})
                        </button>
                      )}
                      {detail.quyDangMo.length > 0 && (
                        <button
                          type="button"
                          onClick={() => setSoTienPhiInput('0')}
                          className="rounded-full border border-[#D8CFC0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#57534E] hover:bg-[#FCFBF8] cursor-pointer"
                        >
                          0 đ (chỉ góp quỹ)
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-end">
                    <div className="sm:col-span-5">
                      <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                        Số tiền trả phí bắt buộc (VNĐ) *
                      </label>
                      <input
                        type="number"
                        min={0}
                        step={1000}
                        value={soTienPhiInput}
                        onChange={(e) => setSoTienPhiInput(e.target.value)}
                        className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 font-mono text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                      />
                    </div>

                    <div className="sm:col-span-4">
                      <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                        Hình thức thanh toán *
                      </label>
                      <select
                        value={hinhThucTT}
                        onChange={(e) => setHinhThucTT(e.target.value as HinhThucThanhToan)}
                        className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                      >
                        <option value="CHUYEN_KHOAN">Chuyển khoản</option>
                        <option value="TIEN_MAT">Tiền mặt</option>
                      </select>
                    </div>

                    <div className="sm:col-span-3">
                      <button
                        type="button"
                        disabled={loadingPreview || detail.tongNo <= 0}
                        onClick={() => void handlePreview()}
                        className="w-full rounded-xl border border-[#0B3B3C] bg-white hover:bg-[#EDF2F0] px-3 py-2 text-xs font-semibold text-[#0B3B3C] disabled:opacity-50 cursor-pointer transition-colors"
                      >
                        {loadingPreview ? 'Đang tính...' : 'Xem trước gạch nợ'}
                      </button>
                    </div>
                  </div>

                  {preview && (
                    <div className="rounded-xl border border-[#C8DAD4] bg-[#EDF2F0] p-3.5 space-y-2">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="font-bold text-[#0B3B3C]">
                          Dự kiến phân bổ gạch nợ ({formatVnd(preview.soTienPhi)})
                        </span>
                        <span className="font-mono text-[#092E2F]">
                          Nợ sau thu: <strong>{formatVnd(preview.tongNoSau)}</strong>
                        </span>
                      </div>
                      <div className="space-y-1">
                        {preview.cacDong.map((line) => (
                          <div
                            key={line.maKPT}
                            className="flex items-center justify-between text-xs bg-white/80 rounded-lg px-3 py-1.5"
                          >
                            <span className="text-[#1C1917]">
                              [{line.kyThu}] {line.tenKhoan} — {line.moTa}
                            </span>
                            <span className="font-mono font-semibold text-[#0B5A48] shrink-0 ml-2">
                              -{formatVnd(line.soTienGach)} (còn {formatVnd(line.conNoSau)})
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {detail.quyDangMo.length > 0 && (
                    <div className="space-y-2">
                      <label className="block text-xs font-semibold text-[#44403C]">
                        Đóng góp quỹ tự nguyện đang mở (tùy chọn)
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {detail.quyDangMo.map((q) => (
                          <div
                            key={q.maDT}
                            className="rounded-xl border border-[#F2D69E] bg-[#FCFBF8] p-3 space-y-1.5"
                          >
                            <div className="text-xs font-semibold text-[#1C1917]">{q.tenDotThu}</div>
                            <div className="text-[11px] text-[#78716C] font-mono">
                              {q.maDT} · Hạn {formatDate(q.hanNop)}
                            </div>
                            <input
                              type="number"
                              min={0}
                              step={10000}
                              placeholder="Nhập số tiền góp (đ)"
                              value={contributions[q.maDT] ?? ''}
                              onChange={(e) =>
                                setContributions((prev) => ({ ...prev, [q.maDT]: e.target.value }))
                              }
                              className="w-full rounded-lg border border-[#D8CFC0] bg-white px-3 py-1.5 font-mono text-xs text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-[#44403C] mb-1.5">
                      Ghi chú phiếu thu
                    </label>
                    <input
                      type="text"
                      maxLength={500}
                      value={ghiChu}
                      onChange={(e) => setGhiChu(e.target.value)}
                      placeholder="Ví dụ: Anh/chị nộp tiền mặt tại văn phòng BQT..."
                      className="w-full rounded-xl border border-[#D8CFC0] bg-white px-3.5 py-2 text-sm text-[#1C1917] focus:border-[#0B3B3C] focus:outline-none"
                    />
                  </div>

                  <div className="pt-2 border-t border-[#D8CFC0] flex flex-wrap items-center justify-between gap-3">
                    <div className="text-xs text-[#44403C]">
                      Tổng thu phiếu này:{' '}
                      <span className="font-mono text-base font-bold text-[#092E2F]">
                        {formatVnd(soTienPhiNum + tongDongGopPreview)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2.5">
                      <button
                        type="button"
                        onClick={onClose}
                        className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] cursor-pointer"
                      >
                        Đóng
                      </button>
                      <button
                        type="submit"
                        disabled={submitting || soTienPhiNum + tongDongGopPreview <= 0}
                        className="rounded-xl bg-[#C9A25B] hover:bg-[#D4B06A] px-5 py-2 text-sm font-bold text-[#092E2F] disabled:opacity-50 cursor-pointer transition-colors"
                      >
                        {submitting ? 'Đang ghi nhận...' : 'Xác nhận thu tiền'}
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </>
          ) : (
            <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-4 py-3 text-sm text-[#BE314F]">
              {error ?? 'Không tải được dữ liệu công nợ hộ gia đình'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
