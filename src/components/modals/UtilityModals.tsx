import { useEffect, useState, type FormEvent } from 'react';
import { feeService } from '../../services';
import type {
  LoaiKhoanThuResponse,
  UtilityApplyResultResponse,
  UtilityImportPreviewResponse,
} from '../../types/fee';
import { getErrorMessage } from '../../utils/error';
import { formatVnd } from '../../utils/format';
import { useToast } from '../ui/ToastProvider';

export function CreateUtilityFeeTypeModal({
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
      setError('Tên khoản thu hộ không được để trống');
      return;
    }

    setSubmitting(true);
    try {
      const created = await feeService.createUtilityType({
        tenLKT: tenLKT.trim(),
        moTa: moTa.trim() || undefined,
      });
      toast.success(`Đã tạo loại thu hộ "${created.tenLKT}"`);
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
            <h3 className="text-base font-bold text-[#092E2F]">Tạo loại khoản thu hộ mới</h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Khoản thu hộ hàng tháng theo thông báo dịch vụ (không có đơn giá cố định)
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
              Tên khoản thu hộ *
            </label>
            <input
              type="text"
              required
              maxLength={100}
              value={tenLKT}
              onChange={(e) => setTenLKT(e.target.value)}
              placeholder="Ví dụ: Tiền rác sinh hoạt / Truyền hình cáp"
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
              placeholder="Thu hộ theo hóa đơn nhà cung cấp hàng tháng..."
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
              {submitting ? 'Đang tạo...' : 'Tạo loại thu hộ'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function UtilityImportModal({
  maDT,
  kyThu,
  onClose,
  onImported,
}: {
  maDT: string;
  kyThu: string;
  onClose: () => void;
  onImported: () => void;
}) {
  const toast = useToast();
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<UtilityImportPreviewResponse | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleFilePreview(file: File | null) {
    setSelectedFile(file);
    setPreview(null);
    setError(null);
    if (!file) return;

    setLoadingPreview(true);
    try {
      const res = await feeService.previewUtilityImport(maDT, file);
      setPreview(res);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoadingPreview(false);
    }
  }

  async function handleConfirmImport() {
    if (!preview || preview.validCount === 0 || saving) return;
    const validItems = preview.rows
      .filter((r) => r.valid && r.maHGD && r.maLKT && r.soTien !== null)
      .map((r) => ({
        maHGD: r.maHGD as string,
        maLKT: r.maLKT as string,
        soTien: r.soTien as number,
        ghiChu: r.ghiChu ?? undefined,
      }));
    if (validItems.length === 0) return;

    setSaving(true);
    setError(null);
    try {
      await feeService.savePeriodUtilities(maDT, { items: validItems });
      toast.success(`Đã lưu ${validItems.length} dòng thu hộ hợp lệ cho kỳ ${kyThu}`);
      onImported();
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="animate-fade-in fixed inset-0 z-50 bg-stone-950/55 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        className="animate-modal-in w-full max-w-4xl max-h-[92vh] flex flex-col rounded-2xl bg-[#FCFBF8] shadow-xl border border-[#D8CFC0] overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-[#D8CFC0] flex items-center justify-between bg-[#F2EDE4] shrink-0">
          <div>
            <h3 className="text-base font-bold text-[#092E2F]">
              Import Excel / CSV thu hộ · Kỳ {kyThu} ({maDT})
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Hỗ trợ dạng dọc (<span className="font-mono font-semibold">Mã căn, Loại dịch vụ, Số tiền, Ghi chú</span>)
              hoặc dạng bảng ngang (<span className="font-mono font-semibold">Mã căn, Điện, Nước, Internet, Ghi chú</span>).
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

        <div className="p-6 overflow-y-auto space-y-4">
          {error && (
            <div className="rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-4 py-2.5 text-sm text-[#BE314F]">
              {error}
            </div>
          )}

          <div className="rounded-2xl border border-dashed border-[#0B3B3C]/40 bg-[#EDF2F0]/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1">
              <label htmlFor="utility-import-file" className="block text-xs font-bold text-[#092E2F]">
                Chọn tệp thông báo từ công ty dịch vụ (.xlsx, .xls, .csv)
              </label>
              <input
                id="utility-import-file"
                type="file"
                accept=".xlsx,.xls,.csv"
                onChange={(e) => {
                  const f = e.target.files?.[0] ?? null;
                  e.target.value = '';
                  void handleFilePreview(f);
                }}
                className="block text-xs text-[#44403C] file:mr-3 file:rounded-lg file:border-0 file:bg-[#0B3B3C] file:px-3 file:py-1.5 file:text-xs file:font-semibold file:text-white hover:file:bg-[#124E4F] cursor-pointer"
              />
              {selectedFile && (
                <div className="text-[11px] text-[#57534E]">
                  Đã chọn: <span className="font-mono font-semibold">{selectedFile.name}</span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void feeService.downloadUtilityTemplate('xlsx')}
                className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3 py-1.5 text-xs font-medium text-[#092E2F] cursor-pointer"
              >
                Tải mẫu .xlsx
              </button>
              <button
                type="button"
                onClick={() => void feeService.downloadUtilityTemplate('csv')}
                className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#F2EDE4] px-3 py-1.5 text-xs font-medium text-[#092E2F] cursor-pointer"
              >
                Tải mẫu .csv
              </button>
            </div>
          </div>

          {loadingPreview && (
            <div className="rounded-xl border border-[#D8CFC0] bg-[#F7F4EC] p-4 text-xs text-[#57534E]">
              Đang đọc và kiểm tra từng dòng dữ liệu...
            </div>
          )}

          {preview && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full border border-[#D8CFC0] bg-[#F2EDE4] px-3 py-1 font-semibold text-[#092E2F]">
                    Tổng: {preview.totalRows} dòng
                  </span>
                  <span className="rounded-full border border-[#B3DEC9] bg-[#E6F4EE] px-3 py-1 font-semibold text-[#0B5A48]">
                    Hợp lệ: {preview.validCount}
                  </span>
                  {preview.errorCount > 0 && (
                    <span className="rounded-full border border-[#F1C4CC] bg-[#FBECEF] px-3 py-1 font-semibold text-[#BE314F]">
                      Dòng lỗi: {preview.errorCount}
                    </span>
                  )}
                </div>
                {preview.errorCount > 0 && (
                  <span className="text-[11px] text-[#BE314F] font-medium">
                    Các dòng lỗi sẽ bị bỏ qua nếu bạn tiếp tục lưu các dòng hợp lệ.
                  </span>
                )}
              </div>

              <div className="rounded-xl border border-[#D8CFC0] overflow-x-auto max-h-80">
                <table className="w-full divide-y divide-[#E2DACB] text-xs">
                  <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6] sticky top-0">
                    <tr>
                      <th className="px-3 py-2.5">Dòng</th>
                      <th className="px-3 py-2.5">Mã căn</th>
                      <th className="px-3 py-2.5">Hộ gia đình</th>
                      <th className="px-3 py-2.5">Dịch vụ</th>
                      <th className="px-3 py-2.5 text-right">Số tiền</th>
                      <th className="px-3 py-2.5">Kết quả kiểm tra</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5DEC9]">
                    {preview.rows.map((row) => (
                      <tr
                        key={`${row.rowNumber}-${row.maCanInput}-${row.loaiDichVuInput}`}
                        className={row.valid ? 'bg-[#FCFBF8]' : 'bg-[#FBECEF]/75'}
                      >
                        <td className="px-3 py-2 font-mono text-[#57534E]">{row.rowNumber}</td>
                        <td className="px-3 py-2 font-mono font-semibold text-[#1C1917]">
                          {row.maCanInput || '—'}
                          {row.soCanHo && row.soCanHo !== row.maCanInput && (
                            <span className="ml-1 text-[10px] font-normal text-[#78716C]">
                              (Phòng {row.soCanHo})
                            </span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-[#44403C]">
                          {row.tenHo ? (
                            <>
                              <span>{row.tenHo}</span>{' '}
                              <span className="font-mono text-[10px] text-[#78716C]">({row.maHGD})</span>
                            </>
                          ) : (
                            <span className="text-[#8C8478]">—</span>
                          )}
                        </td>
                        <td className="px-3 py-2 text-[#1C1917]">
                          {row.tenLKT ?? (row.loaiDichVuInput || '—')}
                        </td>
                        <td className="px-3 py-2 text-right font-mono font-semibold text-[#092E2F] whitespace-nowrap">
                          {row.soTien !== null ? formatVnd(row.soTien) : row.soTienInput || '—'}
                        </td>
                        <td className="px-3 py-2">
                          {row.valid ? (
                            <span className="inline-flex rounded-full border border-[#B3DEC9] bg-[#E6F4EE] px-2 py-0.5 text-[11px] font-medium text-[#0B5A48]">
                              Hợp lệ
                            </span>
                          ) : (
                            <span className="text-[11px] font-semibold text-[#BE314F]">
                              {row.errorMessage}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="pt-2 flex justify-end gap-2.5 border-t border-[#E6DFD3]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={!preview || preview.validCount === 0 || saving || loadingPreview}
              onClick={() => void handleConfirmImport()}
              className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 cursor-pointer"
            >
              {saving
                ? 'Đang lưu...'
                : preview
                  ? `Lưu ${preview.validCount} dòng hợp lệ`
                  : 'Lưu dữ liệu'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UtilityApplyModal({
  maDT,
  kyThu,
  onClose,
  onApplied,
}: {
  maDT: string;
  kyThu: string;
  onClose: () => void;
  onApplied: (result: UtilityApplyResultResponse) => void;
}) {
  const toast = useToast();
  const [preview, setPreview] = useState<UtilityApplyResultResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [applying, setApplying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    feeService
      .previewApplyUtilities(maDT)
      .then((res) => {
        if (active) setPreview(res);
      })
      .catch((err) => {
        const msg = getErrorMessage(err);
        if (active) setError(msg);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [maDT]);

  async function handleConfirm() {
    if (applying) return;
    setApplying(true);
    setError(null);
    try {
      const res = await feeService.applyUtilitiesToNotices(maDT);
      toast.success(
        `Đã bổ sung ${res.soDongThemMoi} dòng mới và cập nhật ${res.soDongCapNhat} dòng cho ${res.soThongBaoBoSung} thông báo kỳ ${kyThu}`,
      );
      onApplied(res);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setApplying(false);
    }
  }

  const hasChanges =
    preview !== null &&
    (preview.soDongThemMoi > 0 || preview.soDongCapNhat > 0 || preview.soDongXoa > 0);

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
              Đưa khoản thu hộ vào thông báo kỳ {kyThu}
            </h3>
            <p className="text-xs text-[#57534E] mt-0.5">
              Bổ sung từng dòng điện, nước, internet vào các thông báo phí tháng đã tạo và tính lại tổng tiền.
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

          {loading ? (
            <div className="h-24 rounded-xl bg-[#E6DFD3]/70 animate-pulse" />
          ) : preview ? (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-[#D8CFC0] bg-white p-3">
                  <div className="text-[11px] text-[#78716C]">Thông báo được cập nhật</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#092E2F]">
                    {preview.soThongBaoBoSung}
                  </div>
                </div>
                <div className="rounded-xl border border-[#B3DEC9] bg-[#E6F4EE] p-3">
                  <div className="text-[11px] text-[#0B5A48]">Tổng tiền thu hộ đưa vào</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#0B5A48]">
                    {formatVnd(preview.tongTienThuHoBoSung)}
                  </div>
                </div>
                <div className="rounded-xl border border-[#D8CFC0] bg-white p-3">
                  <div className="text-[11px] text-[#78716C]">Dòng thêm mới / Cập nhật</div>
                  <div className="mt-1 font-mono text-sm font-bold text-[#1E3A6D]">
                    +{preview.soDongThemMoi} mới · {preview.soDongCapNhat} cập nhật
                    {preview.soDongXoa > 0 ? ` · −${preview.soDongXoa} xóa` : ''}
                  </div>
                </div>
                <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3] p-3">
                  <div className="text-[11px] text-[#8F6820]">Hộ chưa có thông báo</div>
                  <div className="mt-1 font-mono text-lg font-bold text-[#8F6820]">
                    {preview.soHoChuaCoThongBao}
                  </div>
                </div>
              </div>

              {preview.canhBao.length > 0 && (
                <div className="rounded-xl border border-[#F2D69E] bg-[#FDF4E3]/75 px-3.5 py-2.5 text-xs text-[#8F6820] space-y-1">
                  {preview.canhBao.map((w, idx) => (
                    <div key={idx}>• {w}</div>
                  ))}
                </div>
              )}

              {!hasChanges && (
                <div className="rounded-xl border border-[#D8CFC0] bg-[#F2EDE4]/60 px-3.5 py-2.5 text-xs text-[#57534E]">
                  Không có dòng thu hộ mới hoặc thay đổi nào cần bổ sung vào các thông báo đã tạo.
                </div>
              )}
            </>
          ) : null}

          <div className="pt-1 flex justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-[#D8CFC0] bg-white px-4 py-2 text-sm font-medium text-[#44403C] hover:bg-[#F2EDE4] cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="button"
              disabled={loading || applying || !hasChanges}
              onClick={() => void handleConfirm()}
              className="rounded-xl bg-[#C9A25B] hover:bg-[#D4B06A] px-4 py-2 text-sm font-bold text-[#092E2F] disabled:opacity-50 cursor-pointer"
            >
              {applying ? 'Đang cập nhật...' : 'Xác nhận đưa vào thông báo'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
