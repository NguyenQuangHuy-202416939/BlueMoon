import { useCallback, useEffect, useMemo, useState } from 'react';
import { feeService } from '../services';
import type {
  DotThuResponse,
  UtilityEntryItemRequest,
  UtilityEntryResponse,
  UtilityPeriodOverviewResponse,
} from '../types/fee';
import { getErrorMessage } from '../utils/error';
import { formatVnd } from '../utils/format';
import { UtilityApplyModal, UtilityImportModal } from './modals/UtilityModals';
import { EmptyState } from './ui/EmptyState';
import { Skeleton, TableSkeletonRows } from './ui/Skeleton';
import { useToast } from './ui/ToastProvider';

interface UtilityBillingPanelProps {
  canEdit: boolean;
  periods: DotThuResponse[];
  initialMaDT?: string;
  onNoticesUpdated: () => void;
}

function cellKey(maHGD: string, maLKT: string): string {
  return `${maHGD}::${maLKT}`;
}

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .toLowerCase()
    .trim();
}

export function UtilityBillingPanel({
  canEdit,
  periods,
  initialMaDT,
  onNoticesUpdated,
}: UtilityBillingPanelProps) {
  const toast = useToast();
  const [selectedMaDT, setSelectedMaDT] = useState<string>(() => {
    if (initialMaDT) return initialMaDT;
    const open = periods.find((p) => p.trangThai !== 'DA_KHOA');
    return open?.maDT ?? periods[0]?.maDT ?? '';
  });

  useEffect(() => {
    if (initialMaDT && periods.some((p) => p.maDT === initialMaDT)) {
      setSelectedMaDT(initialMaDT);
    }
  }, [initialMaDT, periods]);

  useEffect(() => {
    if (periods.length === 0) {
      if (selectedMaDT) setSelectedMaDT('');
      return;
    }
    if (!selectedMaDT || !periods.some((p) => p.maDT === selectedMaDT)) {
      const open = periods.find((p) => p.trangThai !== 'DA_KHOA');
      setSelectedMaDT(open?.maDT ?? periods[0].maDT);
    }
  }, [periods, selectedMaDT]);

  const [overview, setOverview] = useState<UtilityPeriodOverviewResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchKeyword, setSearchKeyword] = useState('');

  // Map `${maHGD}::${maLKT}` -> raw string value in input
  const [draftAmounts, setDraftAmounts] = useState<Record<string, string>>({});
  const [draftNotes, setDraftNotes] = useState<Record<string, string>>({});
  const [dirtyNoteHouseholds, setDirtyNoteHouseholds] = useState<Record<string, boolean>>({});
  const [showManualPreview, setShowManualPreview] = useState(false);
  const [savingManual, setSavingManual] = useState(false);

  const [importModalOpen, setImportModalOpen] = useState(false);
  const [applyModalOpen, setApplyModalOpen] = useState(false);

  const syncDraftsFromOverview = useCallback((data: UtilityPeriodOverviewResponse) => {
    const nextAmounts: Record<string, string> = {};
    const nextNotes: Record<string, string> = {};
    for (const entry of data.entries) {
      nextAmounts[cellKey(entry.maHGD, entry.maLKT)] = String(Math.round(entry.soTien));
      if (entry.ghiChu && !nextNotes[entry.maHGD]) {
        nextNotes[entry.maHGD] = entry.ghiChu;
      }
    }
    setDraftAmounts(nextAmounts);
    setDraftNotes(nextNotes);
    setDirtyNoteHouseholds({});
    setShowManualPreview(false);
  }, []);

  const loadOverview = useCallback(async () => {
    if (!selectedMaDT) {
      setOverview(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await feeService.getPeriodUtilities(selectedMaDT);
      setOverview(data);
      syncDraftsFromOverview(data);
    } catch (err) {
      const msg = getErrorMessage(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  }, [selectedMaDT, syncDraftsFromOverview, toast]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const entryMap = useMemo(() => {
    const map = new Map<string, UtilityEntryResponse>();
    if (overview) {
      for (const e of overview.entries) {
        map.set(cellKey(e.maHGD, e.maLKT), e);
      }
    }
    return map;
  }, [overview]);

  const noticeSet = useMemo(() => new Set(overview?.noticeMaHGDs ?? []), [overview]);
  const isPeriodLocked = overview?.trangThaiDot === 'DA_KHOA';
  const editable = canEdit && !isPeriodLocked && Boolean(overview);

  const filteredHouseholds = useMemo(() => {
    if (!overview) return [];
    const q = normalizeText(searchKeyword);
    if (!q) return overview.households;
    return overview.households.filter((h) => {
      const hay = normalizeText(
        `${h.soCanHo} ${h.maCanHo} ${h.maHGD} ${h.tenHo ?? ''} ${h.tenChuHo ?? ''}`,
      );
      return hay.includes(q);
    });
  }, [overview, searchKeyword]);

  const validationState = useMemo(() => {
    const errors: Array<{ label: string; message: string }> = [];
    const items: UtilityEntryItemRequest[] = [];
    const dirtyItems: UtilityEntryItemRequest[] = [];
    let totalAmount = 0;

    if (!overview) {
      return { errors, items, dirtyItems, totalAmount, cellErrors: new Set<string>() };
    }

    const cellErrors = new Set<string>();
    for (const h of overview.households) {
      const isNoteDirty = Boolean(dirtyNoteHouseholds[h.maHGD]);
      const editedNote = draftNotes[h.maHGD]?.trim() || undefined;
      for (const ut of overview.utilityTypes) {
        const k = cellKey(h.maHGD, ut.maLKT);
        const existing = entryMap.get(k);
        const isPaid = Boolean(existing?.daThanhToanTrenThongBao && existing.daThanhToanTrenThongBao > 0);
        const effectiveNote = isNoteDirty ? editedNote : (existing?.ghiChu?.trim() || undefined);
        const raw = (draftAmounts[k] ?? '').trim();

        if (raw === '') {
          if (existing && !isPaid) {
            const item: UtilityEntryItemRequest = {
              maHGD: h.maHGD,
              maLKT: ut.maLKT,
              soTien: 0,
              ghiChu: effectiveNote,
            };
            items.push(item);
            if (Math.round(existing.soTien) !== 0 || isNoteDirty) {
              dirtyItems.push(item);
            }
          }
          continue;
        }
        const parsed = Number(raw.replace(/[,\s]/g, ''));
        if (!Number.isFinite(parsed)) {
          cellErrors.add(k);
          errors.push({
            label: `Phòng ${h.soCanHo} · ${ut.tenLKT}`,
            message: `Số tiền "${raw}" không hợp lệ`,
          });
          continue;
        }
        if (parsed < 0) {
          cellErrors.add(k);
          errors.push({
            label: `Phòng ${h.soCanHo} · ${ut.tenLKT}`,
            message: `Số tiền không được âm (${raw})`,
          });
          continue;
        }
        if (!Number.isInteger(parsed)) {
          cellErrors.add(k);
          errors.push({
            label: `Phòng ${h.soCanHo} · ${ut.tenLKT}`,
            message: `Số tiền phải là số nguyên đồng (${raw})`,
          });
          continue;
        }
        const item: UtilityEntryItemRequest = {
          maHGD: h.maHGD,
          maLKT: ut.maLKT,
          soTien: parsed,
          ghiChu: effectiveNote,
        };
        items.push(item);
        totalAmount += parsed;

        const amountChanged = !existing || Math.round(existing.soTien) !== parsed;
        const noteChanged = isNoteDirty && (existing?.ghiChu?.trim() || undefined) !== effectiveNote;
        if (!isPaid && (amountChanged || noteChanged)) {
          dirtyItems.push(item);
        }
      }
    }

    return { errors, items, dirtyItems, totalAmount, cellErrors };
  }, [overview, draftAmounts, draftNotes, dirtyNoteHouseholds, entryMap]);

  const hasUnsavedChanges = validationState.dirtyItems.length > 0;

  async function handleSaveManual() {
    if (!overview || !editable || savingManual) return;
    if (validationState.errors.length > 0) {
      setShowManualPreview(true);
      toast.error(`Có ${validationState.errors.length} ô dữ liệu chưa hợp lệ`);
      return;
    }
    if (validationState.items.length === 0) {
      toast.error('Chưa có khoản thu hộ nào được nhập');
      return;
    }
    if (validationState.dirtyItems.length === 0) {
      toast.success('Dữ liệu nhập tay đã khớp với hệ thống, không có thay đổi mới cần lưu');
      return;
    }

    const payloadItems = validationState.dirtyItems;

    setSavingManual(true);
    try {
      const updated = await feeService.savePeriodUtilities(overview.maDT, {
        items: payloadItems,
      });
      setOverview(updated);
      syncDraftsFromOverview(updated);
      toast.success(
        `Đã lưu ${payloadItems.length} khoản thu hộ cho kỳ ${updated.kyThu} (tổng toàn kỳ ${formatVnd(validationState.totalAmount)})`,
      );
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingManual(false);
    }
  }

  const savedPositiveCount = useMemo(
    () => (overview?.entries ?? []).filter((e) => e.soTien > 0).length,
    [overview],
  );
  const unsyncedCount = useMemo(
    () =>
      (overview?.entries ?? []).filter(
        (e) =>
          e.daCoThongBao &&
          ((e.soTien > 0 && !e.daDuaVaoThongBao) ||
            (e.daDuaVaoThongBao &&
              e.soTienTrenThongBao !== null &&
              Math.round(e.soTienTrenThongBao) !== Math.round(e.soTien))),
      ).length,
    [overview],
  );

  if (periods.length === 0) {
    return (
      <section className="rounded-2xl border border-[#D8CFC0] bg-[#FCFBF8] p-8">
        <EmptyState
          title="Chưa có kỳ thu phí tháng nào"
          description="Hãy tạo một kỳ thu phí tháng trước khi nhập hoặc import số tiền điện, nước, internet."
        />
      </section>
    );
  }

  return (
    <section className="rounded-2xl overflow-hidden border border-[#D8CFC0] bg-[#FCFBF8]">
      {/* Toolbar */}
      <div className="bg-[#F2EDE4] border-b border-[#D8CFC0] px-5 py-4 space-y-3">
        <div className="flex flex-col xl:flex-row xl:items-center xl:justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="text-sm font-bold text-[#092E2F]">
                Thu hộ Điện · Nước · Internet theo tháng
              </h3>
              {isPeriodLocked && (
                <span className="inline-flex rounded-full border border-[#F2D69E] bg-[#FDF4E3] px-2.5 py-0.5 text-[11px] font-semibold text-[#8F6820]">
                  Kỳ đã khóa (chỉ xem)
                </span>
              )}
              {unsyncedCount > 0 && (
                <span className="inline-flex rounded-full border border-[#F1C4CC] bg-[#FBECEF] px-2.5 py-0.5 text-[11px] font-semibold text-[#BE314F]">
                  {unsyncedCount} khoản chưa đưa vào thông báo
                </span>
              )}
            </div>
            <p className="text-xs text-[#57534E] mt-0.5">
              Nhập tay từng hộ hoặc import tệp Excel/CSV từ công ty dịch vụ, xem trước lỗi rồi đưa vào thông báo phí tháng.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={selectedMaDT}
              onChange={(e) => setSelectedMaDT(e.target.value)}
              aria-label="Chọn kỳ thu hộ"
              className="rounded-xl border border-[#D8CFC0] bg-white px-3 py-2 text-xs sm:text-sm font-medium text-[#092E2F] focus:border-[#0B3B3C] focus:outline-none"
            >
              {periods.map((p) => (
                <option key={p.maDT} value={p.maDT}>
                  Kỳ {p.kyThu} ({p.maDT}) {p.trangThai === 'DA_KHOA' ? '· Đã khóa' : ''}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => void feeService.downloadUtilityTemplate('xlsx')}
              className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#EAE2D3] px-3 py-2 text-xs font-medium text-[#44403C] cursor-pointer transition-colors"
            >
              Mẫu Excel (.xlsx)
            </button>

            <button
              type="button"
              onClick={() => void feeService.downloadUtilityTemplate('csv')}
              className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#EAE2D3] px-3 py-2 text-xs font-medium text-[#44403C] cursor-pointer transition-colors"
            >
              Mẫu CSV
            </button>

            {canEdit && (
              <>
                <button
                  type="button"
                  disabled={!editable}
                  onClick={() => setImportModalOpen(true)}
                  className="rounded-xl border border-[#0B3B3C] bg-white hover:bg-[#EDF2F0] px-3 py-2 text-xs font-semibold text-[#0B3B3C] disabled:opacity-50 cursor-pointer transition-colors"
                >
                  Import Excel / CSV
                </button>

                <button
                  type="button"
                  disabled={!editable || (savedPositiveCount === 0 && unsyncedCount === 0)}
                  onClick={() => {
                    if (hasUnsavedChanges) {
                      toast.error(
                        'Bạn có thay đổi chưa lưu ở bảng nhập tay. Vui lòng nhấn "Lưu bảng nhập tay" trước khi đưa vào thông báo.',
                      );
                      return;
                    }
                    setApplyModalOpen(true);
                  }}
                  className="rounded-xl bg-[#C9A25B] hover:bg-[#D4B06A] px-3.5 py-2 text-xs font-bold text-[#092E2F] disabled:opacity-50 cursor-pointer transition-colors"
                >
                  Đưa vào thông báo phí tháng
                </button>
              </>
            )}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Lọc theo phòng, tên hộ, chủ hộ..."
            className="w-full sm:w-72 rounded-xl border border-[#D8CFC0] bg-[#FCFBF8] px-3.5 py-1.5 text-xs sm:text-sm text-[#1C1917] placeholder:text-[#8C8478] focus:bg-white focus:border-[#0B3B3C] focus:outline-none"
          />

          {editable && (
            <div className="flex flex-wrap items-center gap-2">
              {hasUnsavedChanges && (
                <span className="inline-flex rounded-full border border-[#F2D69E] bg-[#FDF4E3] px-2.5 py-0.5 text-[11px] font-semibold text-[#8F6820]">
                  {validationState.dirtyItems.length} thay đổi chưa lưu
                </span>
              )}
              <button
                type="button"
                onClick={() => setShowManualPreview((v) => !v)}
                className="rounded-xl border border-[#D8CFC0] bg-white hover:bg-[#EAE2D3] px-3 py-1.5 text-xs font-semibold text-[#092E2F] cursor-pointer"
              >
                {showManualPreview ? 'Ẩn xem trước' : 'Xem trước bảng nhập tay'}
              </button>
              <button
                type="button"
                disabled={savingManual}
                onClick={() => void handleSaveManual()}
                className="rounded-xl bg-[#0B3B3C] hover:bg-[#124E4F] px-3.5 py-1.5 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
              >
                {savingManual ? 'Đang lưu...' : 'Lưu bảng nhập tay'}
              </button>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div className="m-4 rounded-xl bg-[#FBECEF] border border-[#F1C4CC] px-4 py-3 text-xs font-medium text-[#BE314F]">
          {error}
        </div>
      )}

      {/* Manual Preview & Validation Panel */}
      {(showManualPreview || validationState.errors.length > 0) && overview && (
        <div className="mx-5 mt-4 rounded-2xl border border-[#C8DAD4] bg-[#EDF2F0] p-4 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0B3B3C]">
              Xem trước dữ liệu nhập tay · Kỳ {overview.kyThu}
            </span>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span>
                Số ô có dữ liệu:{' '}
                <strong className="font-mono text-[#092E2F]">{validationState.items.length}</strong>
                {hasUnsavedChanges && (
                  <span className="ml-1 text-[#8F6820] font-semibold">
                    ({validationState.dirtyItems.length} thay đổi mới)
                  </span>
                )}
              </span>
              <span>
                Tổng tiền thu hộ:{' '}
                <strong className="font-mono text-[#0B5A48]">
                  {formatVnd(validationState.totalAmount)}
                </strong>
              </span>
            </div>
          </div>

          {validationState.errors.length > 0 ? (
            <div className="rounded-xl border border-[#F1C4CC] bg-[#FBECEF] p-3 text-xs text-[#BE314F] space-y-1">
              <div className="font-bold">
                Phát hiện {validationState.errors.length} lỗi cần sửa trước khi lưu:
              </div>
              {validationState.errors.map((errItem, idx) => (
                <div key={idx}>
                  • <strong>{errItem.label}:</strong> {errItem.message}
                </div>
              ))}
            </div>
          ) : (
            <div className="text-xs text-[#0B5A48]">
              Tất cả dữ liệu nhập tay đều hợp lệ. Nhấn <strong>Lưu bảng nhập tay</strong> để ghi nhận.
            </div>
          )}
        </div>
      )}

      {/* Table */}
      <div className="overflow-x-auto mt-2">
        {loading ? (
          <div className="p-5 space-y-3">
            <Skeleton className="h-8 w-64" />
            <table className="w-full">
              <tbody>
                <TableSkeletonRows rows={5} cols={5} />
              </tbody>
            </table>
          </div>
        ) : !overview || overview.utilityTypes.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Chưa có loại khoản thu hộ đang hoạt động"
              description="Hãy tạo loại thu hộ (điện, nước, internet) trong tab Loại khoản thu."
            />
          </div>
        ) : filteredHouseholds.length === 0 ? (
          <div className="p-8">
            <EmptyState
              title="Không có hộ gia đình phù hợp"
              description="Thử xóa từ khóa tìm kiếm để xem toàn bộ hộ đang ở."
            />
          </div>
        ) : (
          <table className="w-full divide-y divide-[#E2DACB] text-sm">
            <thead className="bg-[#113C3D] text-left text-[11px] font-semibold uppercase tracking-wider text-[#F3EFE6]">
              <tr>
                <th className="px-4 py-3.5">Căn hộ &amp; Hộ gia đình</th>
                {overview.utilityTypes.map((ut) => (
                  <th key={ut.maLKT} className="px-3 py-3.5 text-right min-w-[140px]">
                    {ut.tenLKT}
                  </th>
                ))}
                <th className="px-3 py-3.5 min-w-[160px]">Ghi chú</th>
                <th className="px-4 py-3.5 text-right">Tổng thu hộ</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5DEC9]">
              {filteredHouseholds.map((h) => {
                const hasNotice = noticeSet.has(h.maHGD);
                let rowSum = 0;
                for (const ut of overview.utilityTypes) {
                  const val = Number((draftAmounts[cellKey(h.maHGD, ut.maLKT)] ?? '').replace(/[,\s]/g, ''));
                  if (Number.isFinite(val) && val > 0) rowSum += val;
                }

                return (
                  <tr
                    key={h.maHGD}
                    className="odd:bg-[#FCFBF8] even:bg-[#F4EFE6] hover:bg-[#EAE2D3]/70 transition-colors"
                  >
                    <td className="px-4 py-3 align-top">
                      <div className="font-semibold text-[#1C1917]">
                        Phòng {h.soCanHo}{' '}
                        <span className="text-xs font-normal text-[#78716C]">· Tầng {h.tang}</span>
                      </div>
                      <div className="text-xs text-[#57534E]">
                        {h.tenHo ?? h.tenChuHo ?? h.maHGD}{' '}
                        <span className="font-mono text-[11px] text-[#78716C]">({h.maHGD})</span>
                      </div>
                      <div className="mt-1">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[10px] font-medium ${
                            hasNotice
                              ? 'border-[#B3DEC9] bg-[#E6F4EE] text-[#0B5A48]'
                              : 'border-[#F2D69E] bg-[#FDF4E3] text-[#8F6820]'
                          }`}
                        >
                          {hasNotice ? 'Đã có thông báo kỳ' : 'Chưa phát hành TB'}
                        </span>
                      </div>
                    </td>

                    {overview.utilityTypes.map((ut) => {
                      const k = cellKey(h.maHGD, ut.maLKT);
                      const savedEntry = entryMap.get(k);
                      const val = draftAmounts[k] ?? '';
                      const hasCellError = validationState.cellErrors.has(k);
                      const isPaidOnNotice = Boolean(
                        savedEntry?.daThanhToanTrenThongBao && savedEntry.daThanhToanTrenThongBao > 0,
                      );
                      const synced =
                        savedEntry?.daDuaVaoThongBao &&
                        savedEntry.soTienTrenThongBao !== null &&
                        Math.round(savedEntry.soTienTrenThongBao) === Math.round(savedEntry.soTien);

                      return (
                        <td key={ut.maLKT} className="px-3 py-3 align-top text-right">
                          {editable ? (
                            <input
                              type="number"
                              step="1000"
                              disabled={isPaidOnNotice}
                              title={
                                isPaidOnNotice
                                  ? 'Khoản này đã phát sinh thanh toán trên thông báo, không thể sửa số tiền'
                                  : undefined
                              }
                              value={val}
                              onChange={(e) =>
                                setDraftAmounts((prev) => ({ ...prev, [k]: e.target.value }))
                              }
                              placeholder="0"
                              aria-label={`${ut.tenLKT} - Phòng ${h.soCanHo}`}
                              className={`w-32 rounded-lg border px-2.5 py-1.5 text-right font-mono text-xs focus:outline-none ${
                                isPaidOnNotice
                                  ? 'border-[#B3DEC9] bg-[#E6F4EE]/70 text-[#0B5A48] cursor-not-allowed'
                                  : hasCellError
                                    ? 'border-[#BE314F] bg-[#FBECEF] text-[#BE314F]'
                                    : 'border-[#D8CFC0] bg-white text-[#1C1917] focus:border-[#0B3B3C]'
                              }`}
                            />
                          ) : (
                            <span className="font-mono text-xs font-semibold text-[#092E2F]">
                              {savedEntry ? formatVnd(savedEntry.soTien) : '—'}
                            </span>
                          )}

                          {savedEntry && (savedEntry.soTien > 0 || savedEntry.daDuaVaoThongBao) && (
                            <div className="mt-1 text-[10px]">
                              {isPaidOnNotice ? (
                                <span className="text-[#0B5A48] font-semibold">Đã thu tiền</span>
                              ) : savedEntry.soTien === 0 && savedEntry.daDuaVaoThongBao ? (
                                <span className="text-[#BE314F] font-medium">Chờ xóa khỏi TB</span>
                              ) : synced ? (
                                <span className="text-[#0B5A48] font-medium">Đã trên TB</span>
                              ) : savedEntry.daCoThongBao ? (
                                <span className="text-[#8F6820] font-medium">Chờ đưa vào TB</span>
                              ) : null}
                            </div>
                          )}
                        </td>
                      );
                    })}

                    <td className="px-3 py-3 align-top">
                      {editable ? (
                        <input
                          type="text"
                          maxLength={200}
                          value={draftNotes[h.maHGD] ?? ''}
                          onChange={(e) => {
                            setDraftNotes((prev) => ({ ...prev, [h.maHGD]: e.target.value }));
                            setDirtyNoteHouseholds((prev) => ({ ...prev, [h.maHGD]: true }));
                          }}
                          placeholder="Chỉ số / ghi chú..."
                          className="w-full rounded-lg border border-[#D8CFC0] bg-white px-2.5 py-1.5 text-xs text-[#1C1917] placeholder:text-[#8C8478] focus:border-[#0B3B3C] focus:outline-none"
                        />
                      ) : (
                        <span className="text-xs text-[#57534E]">
                          {draftNotes[h.maHGD] || '—'}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 align-top text-right font-mono text-xs font-bold text-[#092E2F] whitespace-nowrap">
                      {formatVnd(rowSum)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {importModalOpen && overview && (
        <UtilityImportModal
          maDT={overview.maDT}
          kyThu={overview.kyThu}
          onClose={() => setImportModalOpen(false)}
          onImported={() => {
            setImportModalOpen(false);
            void loadOverview();
          }}
        />
      )}

      {applyModalOpen && overview && (
        <UtilityApplyModal
          maDT={overview.maDT}
          kyThu={overview.kyThu}
          onClose={() => setApplyModalOpen(false)}
          onApplied={() => {
            setApplyModalOpen(false);
            void loadOverview();
            onNoticesUpdated();
          }}
        />
      )}
    </section>
  );
}
