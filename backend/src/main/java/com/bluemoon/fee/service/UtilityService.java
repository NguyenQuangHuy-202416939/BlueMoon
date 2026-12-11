package com.bluemoon.fee.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.common.security.CurrentUserService;
import com.bluemoon.common.util.ExcelExporter;
import com.bluemoon.fee.dto.LoaiKhoanThuResponse;
import com.bluemoon.fee.dto.UtilityApplyResultResponse;
import com.bluemoon.fee.dto.UtilityBatchSaveRequest;
import com.bluemoon.fee.dto.UtilityBatchSaveRequest.UtilityEntryItemRequest;
import com.bluemoon.fee.dto.UtilityEntryResponse;
import com.bluemoon.fee.dto.UtilityImportPreviewResponse;
import com.bluemoon.fee.dto.UtilityImportPreviewResponse.UtilityImportPreviewRow;
import com.bluemoon.fee.dto.UtilityPeriodOverviewResponse;
import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.KhoanPhaiThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.entity.ThongBaoThu;
import com.bluemoon.fee.entity.ThuHoHangThang;
import com.bluemoon.fee.repository.DotThuRepository;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.fee.repository.LoaiKhoanThuRepository;
import com.bluemoon.fee.repository.ThongBaoThuRepository;
import com.bluemoon.fee.repository.ThuHoHangThangRepository;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.repository.CanHoRepository;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import lombok.RequiredArgsConstructor;
import org.apache.poi.ss.usermodel.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.nio.charset.StandardCharsets;
import java.text.Normalizer;
import java.time.LocalDateTime;
import java.util.*;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/**
 * Nghiệp vụ #23 & #25: Nhập/import tiền điện, nước, internet hàng tháng và đưa vào thông báo phí tháng.
 */
@Service
@RequiredArgsConstructor
public class UtilityService {

    private static final String CACH_TINH_THU_HO = "THU_HO";
    private static final Pattern COMMA_THOUSANDS = Pattern.compile("^-?\\d{1,3}(,\\d{3})+$");
    private static final Pattern DOT_THOUSANDS = Pattern.compile("^-?\\d{1,3}(\\.\\d{3})+$");

    private final DotThuRepository dotThuRepository;
    private final LoaiKhoanThuRepository loaiKhoanThuRepository;
    private final ThuHoHangThangRepository thuHoHangThangRepository;
    private final ThongBaoThuRepository thongBaoThuRepository;
    private final KhoanPhaiThuRepository khoanPhaiThuRepository;
    private final CanHoRepository canHoRepository;
    private final HoGiaDinhQueryService hoGiaDinhQueryService;
    private final CurrentUserService currentUserService;

    private record RawImportRow(int rowNumber, String maCan, String loaiDichVu, String soTien, String ghiChu) {}

    @Transactional(readOnly = true)
    public UtilityPeriodOverviewResponse getPeriodOverview(String maDT) {
        DotThu dot = loadMonthlyPeriodAllowLocked(maDT);
        List<LoaiKhoanThu> utilityTypes = loadActiveUtilityTypes();
        List<HoDangOResponse> households = sortedActiveHouseholds();
        Map<String, HoDangOResponse> hoMap = households.stream()
                .collect(Collectors.toMap(HoDangOResponse::maHGD, Function.identity(), (a, b) -> a));

        Set<String> noticeMaHGDs = thongBaoThuRepository.findMaHGDByDotThu(dot.getMaDT());
        Map<String, KhoanPhaiThu> kptByHoAndType = new HashMap<>();
        for (KhoanPhaiThu k : khoanPhaiThuRepository.findByDotThuMaDTWithNoticeAndType(dot.getMaDT())) {
            String key = key(k.getThongBaoThu().getMaHGD(), k.getLoaiKhoanThu().getMaLKT());
            kptByHoAndType.putIfAbsent(key, k);
        }

        List<UtilityEntryResponse> entries = thuHoHangThangRepository.findByDotThuMaDT(dot.getMaDT()).stream()
                .map(entry -> {
                    HoDangOResponse ho = hoMap.get(entry.getMaHGD());
                    KhoanPhaiThu kpt = kptByHoAndType.get(key(entry.getMaHGD(), entry.getLoaiKhoanThu().getMaLKT()));
                    return new UtilityEntryResponse(
                            entry.getMaThuHo(),
                            dot.getMaDT(),
                            entry.getMaHGD(),
                            ho != null ? ho.soCanHo() : null,
                            ho != null ? ho.tenHo() : null,
                            entry.getLoaiKhoanThu().getMaLKT(),
                            entry.getLoaiKhoanThu().getTenLKT(),
                            entry.getSoTien(),
                            entry.getGhiChu(),
                            entry.getNgayCapNhat(),
                            noticeMaHGDs.contains(entry.getMaHGD()),
                            kpt != null,
                            kpt != null ? kpt.getThanhTien() : null,
                            kpt != null ? kpt.getDaThanhToan() : null
                    );
                })
                .toList();

        return new UtilityPeriodOverviewResponse(
                dot.getMaDT(),
                dot.getKyThu(),
                dot.getTrangThai(),
                utilityTypes.stream().map(LoaiKhoanThuResponse::from).toList(),
                households,
                entries,
                noticeMaHGDs
        );
    }

    @Transactional
    public UtilityPeriodOverviewResponse saveBatch(String maDT, UtilityBatchSaveRequest request) {
        DotThu dot = loadWritableMonthlyPeriod(maDT);
        List<UtilityEntryItemRequest> items = request.items();
        if (items == null || items.isEmpty()) {
            throw new BusinessException("Danh sách khoản thu hộ cần lưu đang trống");
        }

        Map<String, HoDangOResponse> activeHouseholds = hoGiaDinhQueryService.findAllHoDangO().stream()
                .collect(Collectors.toMap(HoDangOResponse::maHGD, Function.identity(), (a, b) -> a));
        Map<String, LoaiKhoanThu> utilityTypes = loadActiveUtilityTypes().stream()
                .collect(Collectors.toMap(LoaiKhoanThu::getMaLKT, Function.identity()));
        Map<String, ThuHoHangThang> existingByKey = thuHoHangThangRepository.findByDotThuMaDT(dot.getMaDT()).stream()
                .collect(Collectors.toMap(
                        e -> key(e.getMaHGD(), e.getLoaiKhoanThu().getMaLKT()),
                        Function.identity(),
                        (a, b) -> a
                ));

        String maTV = currentUserService.getMaTV();
        LocalDateTime now = LocalDateTime.now();
        List<ThuHoHangThang> toSave = new ArrayList<>();
        Set<String> seenKeys = new HashSet<>();

        for (UtilityEntryItemRequest item : items) {
            String maHGD = item.maHGD().trim();
            String maLKT = item.maLKT().trim();

            if (!activeHouseholds.containsKey(maHGD)) {
                throw new BusinessException("Hộ gia đình " + maHGD + " không tồn tại hoặc không còn đang ở");
            }
            LoaiKhoanThu lkt = utilityTypes.get(maLKT);
            if (lkt == null) {
                throw new BusinessException("Loại thu hộ không hợp lệ hoặc đã ngừng: " + maLKT);
            }
            BigDecimal soTien = item.soTien();
            if (soTien == null || soTien.signum() < 0) {
                throw new BusinessException("Số tiền thu hộ không được âm");
            }
            if (soTien.stripTrailingZeros().scale() > 0) {
                throw new BusinessException("Số tiền thu hộ phải là số nguyên đồng");
            }

            String k = key(maHGD, maLKT);
            if (!seenKeys.add(k)) {
                throw new BusinessException("Trùng dữ liệu thu hộ cho hộ " + maHGD + " và khoản " + lkt.getTenLKT());
            }

            ThuHoHangThang entity = existingByKey.getOrDefault(k, new ThuHoHangThang());
            entity.setDotThu(dot);
            entity.setMaHGD(maHGD);
            entity.setLoaiKhoanThu(lkt);
            entity.setSoTien(soTien.setScale(2, RoundingMode.UNNECESSARY));
            entity.setGhiChu(blankToNull(item.ghiChu()));
            entity.setMaNguoiNhap(maTV);
            entity.setNgayCapNhat(now);
            toSave.add(entity);
        }

        thuHoHangThangRepository.saveAll(toSave);
        return getPeriodOverview(dot.getMaDT());
    }

    @Transactional(readOnly = true)
    public UtilityImportPreviewResponse previewImport(String maDT, MultipartFile file) {
        DotThu dot = loadWritableMonthlyPeriod(maDT);
        if (file == null || file.isEmpty()) {
            throw new BusinessException("Vui lòng chọn tệp Excel (.xlsx/.xls) hoặc CSV để xem trước");
        }

        List<RawImportRow> rawRows = parseFile(file);
        if (rawRows.isEmpty()) {
            throw new BusinessException("Tệp không có dòng dữ liệu nào");
        }

        // Index căn hộ theo cả MaCanHo và SoCanHo (không phân biệt hoa thường)
        Map<String, CanHo> canHoByCode = new HashMap<>();
        for (CanHo c : canHoRepository.findAll()) {
            if (c.getMaCanHo() != null) {
                canHoByCode.put(normalizeKey(c.getMaCanHo()), c);
            }
            if (c.getSoCanHo() != null) {
                canHoByCode.put(normalizeKey(c.getSoCanHo()), c);
            }
        }
        Map<String, HoDangOResponse> hoByMaCanHo = hoGiaDinhQueryService.findAllHoDangO().stream()
                .collect(Collectors.toMap(
                        h -> normalizeKey(h.maCanHo()),
                        Function.identity(),
                        (a, b) -> a
                ));

        List<LoaiKhoanThu> utilityTypes = loadActiveUtilityTypes();
        Map<String, LoaiKhoanThu> typeLookup = buildUtilityTypeLookup(utilityTypes);

        List<UtilityImportPreviewRow> previewRows = new ArrayList<>();
        Set<String> seenPairs = new HashSet<>();
        int validCount = 0;
        int errorCount = 0;

        for (RawImportRow raw : rawRows) {
            List<String> errors = new ArrayList<>();

            String maCanInput = raw.maCan();
            CanHo canHo = maCanInput.isEmpty() ? null : canHoByCode.get(normalizeKey(maCanInput));
            HoDangOResponse ho = null;
            if (maCanInput.isEmpty()) {
                errors.add("Thiếu mã căn / số phòng");
            } else if (canHo == null) {
                errors.add("Mã căn '" + maCanInput + "' không tồn tại");
            } else {
                ho = hoByMaCanHo.get(normalizeKey(canHo.getMaCanHo()));
                if (ho == null) {
                    errors.add("Căn hộ " + canHo.getSoCanHo() + " hiện không có hộ đang ở");
                }
            }

            String loaiInput = raw.loaiDichVu();
            LoaiKhoanThu lkt = loaiInput.isEmpty() ? null : resolveUtilityType(loaiInput, typeLookup);
            if (loaiInput.isEmpty()) {
                errors.add("Thiếu loại dịch vụ");
            } else if (lkt == null) {
                errors.add("Loại dịch vụ '" + loaiInput + "' không hợp lệ hoặc đã ngừng");
            }

            BigDecimal parsedAmount = null;
            String amountInput = raw.soTien();
            if (amountInput.isEmpty()) {
                errors.add("Thiếu số tiền");
            } else {
                try {
                    parsedAmount = parseAmount(amountInput);
                    if (parsedAmount.signum() < 0) {
                        errors.add("Số tiền âm (" + amountInput + ")");
                        parsedAmount = null;
                    } else if (parsedAmount.stripTrailingZeros().scale() > 0) {
                        errors.add("Số tiền phải là số nguyên đồng (" + amountInput + ")");
                        parsedAmount = null;
                    }
                } catch (IllegalArgumentException ex) {
                    errors.add("Số tiền không hợp lệ (" + amountInput + ")");
                }
            }

            if (ho != null && lkt != null) {
                String pairKey = key(ho.maHGD(), lkt.getMaLKT());
                if (!seenPairs.add(pairKey)) {
                    errors.add("Trùng dòng " + lkt.getTenLKT() + " cho căn " + ho.soCanHo() + " trong tệp");
                }
            }

            boolean valid = errors.isEmpty();
            if (valid) {
                validCount++;
            } else {
                errorCount++;
            }

            previewRows.add(new UtilityImportPreviewRow(
                    raw.rowNumber(),
                    maCanInput,
                    loaiInput,
                    amountInput,
                    blankToNull(raw.ghiChu()),
                    ho != null ? ho.maHGD() : null,
                    canHo != null ? canHo.getMaCanHo() : null,
                    canHo != null ? canHo.getSoCanHo() : null,
                    ho != null ? ho.tenHo() : null,
                    lkt != null ? lkt.getMaLKT() : null,
                    lkt != null ? lkt.getTenLKT() : null,
                    parsedAmount,
                    valid,
                    valid ? null : String.join("; ", errors)
            ));
        }

        return new UtilityImportPreviewResponse(
                dot.getMaDT(),
                previewRows.size(),
                validCount,
                errorCount,
                previewRows
        );
    }

    @Transactional(readOnly = true)
    public UtilityApplyResultResponse previewApplyToNotices(String maDT) {
        return runApply(maDT, false);
    }

    @Transactional
    public UtilityApplyResultResponse applyToNotices(String maDT) {
        return runApply(maDT, true);
    }

    @Transactional(readOnly = true)
    public byte[] generateTemplate(String format) {
        List<HoDangOResponse> activeHouseholds = sortedActiveHouseholds();
        List<String> sampleRooms = activeHouseholds.stream()
                .limit(3)
                .map(HoDangOResponse::soCanHo)
                .toList();
        if (sampleRooms.isEmpty()) {
            sampleRooms = List.of("501", "502");
        }

        List<String> headers = List.of("Mã căn", "Loại dịch vụ", "Số tiền", "Ghi chú");
        List<List<Object>> rows = new ArrayList<>();
        String[] sampleServices = {"DIEN", "NUOC", "INTERNET"};
        long[] sampleAmounts = {350000L, 120000L, 220000L};
        String[] sampleNotes = {"Tiền điện tháng", "Tiền nước tháng", "Cước internet tháng"};

        for (int i = 0; i < sampleRooms.size(); i++) {
            String room = sampleRooms.get(i);
            for (int j = 0; j < sampleServices.length; j++) {
                rows.add(List.of(room, sampleServices[j], sampleAmounts[j] + i * 25000L, sampleNotes[j]));
            }
        }

        if ("csv".equalsIgnoreCase(format)) {
            StringBuilder sb = new StringBuilder();
            sb.append('\uFEFF'); // UTF-8 BOM để Excel mở tiếng Việt không bị lỗi font
            sb.append(String.join(",", headers)).append("\r\n");
            for (List<Object> row : rows) {
                sb.append(row.stream().map(v -> escapeCsv(String.valueOf(v))).collect(Collectors.joining(",")))
                        .append("\r\n");
            }
            return sb.toString().getBytes(StandardCharsets.UTF_8);
        }

        return ExcelExporter.export("ThuHoMau", headers, rows);
    }

    private UtilityApplyResultResponse runApply(String maDT, boolean writeDb) {
        DotThu dot = loadWritableMonthlyPeriod(maDT);

        List<ThuHoHangThang> entries = thuHoHangThangRepository.findByDotThuMaDT(dot.getMaDT());
        if (entries.isEmpty()) {
            return new UtilityApplyResultResponse(dot.getMaDT(), 0, 0, 0, 0, 0, BigDecimal.ZERO, List.of());
        }

        Map<String, ThongBaoThu> noticesByHo = thongBaoThuRepository.findByDotThu_MaDT(dot.getMaDT()).stream()
                .collect(Collectors.toMap(ThongBaoThu::getMaHGD, Function.identity(), (a, b) -> a));

        Map<String, List<KhoanPhaiThu>> kptByNotice = new HashMap<>();
        for (KhoanPhaiThu k : khoanPhaiThuRepository.findByDotThuMaDTWithNoticeAndType(dot.getMaDT())) {
            kptByNotice.computeIfAbsent(k.getThongBaoThu().getMaTB(), ignored -> new ArrayList<>()).add(k);
        }

        Map<String, List<ThuHoHangThang>> entriesByHo = entries.stream()
                .collect(Collectors.groupingBy(ThuHoHangThang::getMaHGD, LinkedHashMap::new, Collectors.toList()));

        int soThongBaoBoSung = 0;
        int soDongThemMoi = 0;
        int soDongCapNhat = 0;
        int soDongXoa = 0;
        int soHoChuaCoThongBao = 0;
        BigDecimal tongTienThuHoBoSung = BigDecimal.ZERO;
        List<String> canhBao = new ArrayList<>();

        for (Map.Entry<String, List<ThuHoHangThang>> group : entriesByHo.entrySet()) {
            String maHGD = group.getKey();
            List<ThuHoHangThang> hoEntries = group.getValue();
            ThongBaoThu tb = noticesByHo.get(maHGD);

            if (tb == null) {
                boolean hasPositive = hoEntries.stream()
                        .anyMatch(e -> e.getSoTien() != null && e.getSoTien().signum() > 0);
                if (hasPositive) {
                    soHoChuaCoThongBao++;
                    if (canhBao.size() < 10) {
                        canhBao.add("Hộ " + maHGD + " chưa có thông báo phí tháng " + dot.getKyThu()
                                + " (sẽ tự động gộp khi chạy Phát hành thông báo).");
                    }
                }
                continue;
            }

            List<KhoanPhaiThu> existingLines = new ArrayList<>(
                    kptByNotice.getOrDefault(tb.getMaTB(), List.of()));
            Map<String, KhoanPhaiThu> lineByType = existingLines.stream()
                    .filter(k -> k.getLoaiKhoanThu() != null && CACH_TINH_THU_HO.equals(k.getLoaiKhoanThu().getCachTinh()))
                    .collect(Collectors.toMap(
                            k -> k.getLoaiKhoanThu().getMaLKT(),
                            Function.identity(),
                            (a, b) -> a
                    ));

            boolean noticeModified = false;
            List<KhoanPhaiThu> toSaveLines = new ArrayList<>();
            List<KhoanPhaiThu> toDeleteLines = new ArrayList<>();

            for (ThuHoHangThang entry : hoEntries) {
                LoaiKhoanThu lkt = entry.getLoaiKhoanThu();
                BigDecimal amount = entry.getSoTien() != null
                        ? entry.getSoTien().setScale(0, RoundingMode.HALF_UP)
                        : BigDecimal.ZERO;
                String description = buildUtilityDescription(lkt, dot, entry.getGhiChu());
                KhoanPhaiThu existing = lineByType.get(lkt.getMaLKT());

                if (existing == null) {
                    if (amount.signum() > 0) {
                        KhoanPhaiThu newLine = new KhoanPhaiThu();
                        newLine.setThongBaoThu(tb);
                        newLine.setLoaiKhoanThu(lkt);
                        newLine.setMaPhuongTien(null);
                        newLine.setSoLuong(BigDecimal.ONE);
                        newLine.setDonGia(amount);
                        newLine.setThanhTien(amount);
                        newLine.setDaThanhToan(BigDecimal.ZERO);
                        newLine.setTrangThai("CHUA_NOP");
                        newLine.setMoTa(description);
                        toSaveLines.add(newLine);
                        existingLines.add(newLine);
                        soDongThemMoi++;
                        tongTienThuHoBoSung = tongTienThuHoBoSung.add(amount);
                        noticeModified = true;
                    }
                    continue;
                }

                BigDecimal daThanhToan = nz(existing.getDaThanhToan());
                BigDecimal oldAmount = nz(existing.getThanhTien()).setScale(0, RoundingMode.HALF_UP);

                if (amount.signum() == 0) {
                    if (daThanhToan.signum() > 0) {
                        throw new BusinessException("Khoản " + lkt.getTenLKT() + " của hộ " + maHGD
                                + " đã có thanh toán, không thể xóa về 0 đ");
                    }
                    toDeleteLines.add(existing);
                    existingLines.remove(existing);
                    soDongXoa++;
                    noticeModified = true;
                } else if (oldAmount.compareTo(amount) != 0 || !Objects.equals(existing.getMoTa(), description)) {
                    if (daThanhToan.signum() > 0 && oldAmount.compareTo(amount) != 0) {
                        throw new BusinessException("Khoản " + lkt.getTenLKT() + " của hộ " + maHGD
                                + " đã phát sinh thanh toán, không thể đổi số tiền");
                    }
                    if (oldAmount.compareTo(amount) != 0) {
                        existing.setDonGia(amount);
                        existing.setThanhTien(amount);
                        tongTienThuHoBoSung = tongTienThuHoBoSung.add(amount);
                    }
                    existing.setMoTa(description);
                    toSaveLines.add(existing);
                    soDongCapNhat++;
                    noticeModified = true;
                }
            }

            if (noticeModified) {
                soThongBaoBoSung++;
                if (writeDb) {
                    if (!toDeleteLines.isEmpty()) {
                        khoanPhaiThuRepository.deleteAll(toDeleteLines);
                    }
                    if (!toSaveLines.isEmpty()) {
                        khoanPhaiThuRepository.saveAll(toSaveLines);
                    }
                    BigDecimal phatSinhMoi = existingLines.stream()
                            .map(k -> nz(k.getThanhTien()))
                            .reduce(BigDecimal.ZERO, BigDecimal::add);
                    tb.setTienPhatSinhKyNay(phatSinhMoi);
                    tb.setTongSoTien(phatSinhMoi.add(nz(tb.getNoCuTonDong())));
                    tb.setTrangThai(computeNoticeStatus(existingLines));
                    thongBaoThuRepository.save(tb);
                }
            }
        }

        return new UtilityApplyResultResponse(
                dot.getMaDT(),
                soThongBaoBoSung,
                soDongThemMoi,
                soDongCapNhat,
                soDongXoa,
                soHoChuaCoThongBao,
                tongTienThuHoBoSung,
                canhBao
        );
    }

    private static String computeNoticeStatus(List<KhoanPhaiThu> lines) {
        if (lines.isEmpty()) {
            return "CHUA_THANH_TOAN";
        }
        boolean allPaid = true;
        boolean anyPaid = false;
        for (KhoanPhaiThu k : lines) {
            BigDecimal paid = nz(k.getDaThanhToan());
            BigDecimal due = nz(k.getThanhTien());
            if (paid.signum() > 0) {
                anyPaid = true;
            }
            if (paid.compareTo(due) < 0) {
                allPaid = false;
            }
        }
        if (allPaid) {
            return "DA_THANH_TOAN";
        }
        return anyPaid ? "CON_THIEU" : "CHUA_THANH_TOAN";
    }

    private static String buildUtilityDescription(LoaiKhoanThu lkt, DotThu dot, String ghiChu) {
        String base = lkt.getTenLKT() + " tháng " + dot.getKyThu();
        String note = blankToNull(ghiChu);
        return note != null ? base + " (" + note + ")" : base;
    }

    private DotThu loadMonthlyPeriodAllowLocked(String maDT) {
        DotThu dot = dotThuRepository.findById(maDT)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy đợt thu: " + maDT));
        if (!"THU_PHI_THANG".equals(dot.getLoaiDot())) {
            throw new BusinessException("Chỉ kỳ thu phí tháng mới có khoản thu hộ");
        }
        return dot;
    }

    private DotThu loadWritableMonthlyPeriod(String maDT) {
        DotThu dot = loadMonthlyPeriodAllowLocked(maDT);
        if ("DA_KHOA".equals(dot.getTrangThai())) {
            throw new BusinessException("Kỳ thu " + dot.getKyThu() + " đã khóa, không thể chỉnh sửa thu hộ");
        }
        return dot;
    }

    private List<LoaiKhoanThu> loadActiveUtilityTypes() {
        return loaiKhoanThuRepository.findByTrangThaiAndLoaiThuAndChuKyThu("HOAT_DONG", "BAT_BUOC", "HANG_THANG")
                .stream()
                .filter(l -> CACH_TINH_THU_HO.equals(l.getCachTinh()))
                .sorted(Comparator
                        .comparing(LoaiKhoanThu::getThuTuGachNo, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(LoaiKhoanThu::getMaLKT))
                .toList();
    }

    private List<HoDangOResponse> sortedActiveHouseholds() {
        return hoGiaDinhQueryService.findAllHoDangO().stream()
                .sorted(Comparator
                        .comparing(HoDangOResponse::tang, Comparator.nullsLast(Comparator.naturalOrder()))
                        .thenComparing(HoDangOResponse::soCanHo, Comparator.nullsLast(Comparator.naturalOrder())))
                .toList();
    }

    private List<RawImportRow> parseFile(MultipartFile file) {
        String name = file.getOriginalFilename() != null
                ? file.getOriginalFilename().toLowerCase(Locale.ROOT)
                : "";
        if (name.endsWith(".csv")) {
            return parseCsv(file);
        }
        if (name.endsWith(".xlsx") || name.endsWith(".xls")) {
            return parseExcel(file);
        }
        throw new BusinessException("Định dạng tệp không hỗ trợ. Chỉ chấp nhận .xlsx, .xls hoặc .csv");
    }

    private List<RawImportRow> parseExcel(MultipartFile file) {
        try (InputStream in = file.getInputStream();
             Workbook workbook = WorkbookFactory.create(in)) {
            if (workbook.getNumberOfSheets() == 0) {
                return List.of();
            }
            Sheet sheet = workbook.getSheetAt(0);
            DataFormatter formatter = new DataFormatter(Locale.ROOT);
            List<RawImportRow> rows = new ArrayList<>();

            int firstRow = sheet.getFirstRowNum();
            int lastRow = sheet.getLastRowNum();
            for (int r = firstRow; r <= lastRow; r++) {
                Row row = sheet.getRow(r);
                if (row == null) {
                    continue;
                }
                String c0 = readCellAsString(row.getCell(0), formatter);
                String c1 = readCellAsString(row.getCell(1), formatter);
                String c2 = readCellAsString(row.getCell(2), formatter);
                String c3 = readCellAsString(row.getCell(3), formatter);

                if (c0.isEmpty() && c1.isEmpty() && c2.isEmpty() && c3.isEmpty()) {
                    continue;
                }
                if (rows.isEmpty() && r == firstRow && isHeaderRow(c0, c1, c2)) {
                    continue;
                }
                rows.add(new RawImportRow(r + 1, c0, c1, c2, c3));
            }
            return rows;
        } catch (IOException | RuntimeException e) {
            throw new BusinessException("Không thể đọc tệp Excel: " + e.getMessage());
        }
    }

    private List<RawImportRow> parseCsv(MultipartFile file) {
        try (BufferedReader reader = new BufferedReader(
                new InputStreamReader(file.getInputStream(), StandardCharsets.UTF_8))) {
            List<RawImportRow> rows = new ArrayList<>();
            String line;
            int lineNum = 0;
            Character delimiter = null;

            while ((line = reader.readLine()) != null) {
                lineNum++;
                if (lineNum == 1 && !line.isEmpty() && line.charAt(0) == '\uFEFF') {
                    line = line.substring(1);
                }
                if (line.trim().isEmpty()) {
                    continue;
                }
                if (delimiter == null) {
                    delimiter = detectCsvDelimiter(line);
                }
                List<String> cols = splitCsvLine(line, delimiter);
                String c0 = cols.size() > 0 ? cols.get(0).trim() : "";
                String c1 = cols.size() > 1 ? cols.get(1).trim() : "";
                String c2 = cols.size() > 2 ? cols.get(2).trim() : "";
                String c3 = cols.size() > 3 ? cols.get(3).trim() : "";

                if (c0.isEmpty() && c1.isEmpty() && c2.isEmpty() && c3.isEmpty()) {
                    continue;
                }
                if (rows.isEmpty() && isHeaderRow(c0, c1, c2)) {
                    continue;
                }
                rows.add(new RawImportRow(lineNum, c0, c1, c2, c3));
            }
            return rows;
        } catch (IOException e) {
            throw new BusinessException("Không thể đọc tệp CSV: " + e.getMessage());
        }
    }

    private static String readCellAsString(Cell cell, DataFormatter formatter) {
        if (cell == null) {
            return "";
        }
        CellType type = cell.getCellType() == CellType.FORMULA
                ? cell.getCachedFormulaResultType()
                : cell.getCellType();
        if (type == CellType.NUMERIC && !DateUtil.isCellDateFormatted(cell)) {
            BigDecimal bd = BigDecimal.valueOf(cell.getNumericCellValue()).stripTrailingZeros();
            return bd.toPlainString();
        }
        return formatter.formatCellValue(cell).trim();
    }

    private static boolean isHeaderRow(String c0, String c1, String c2) {
        String n0 = normalizeKey(c0);
        String n1 = normalizeKey(c1);
        String n2 = normalizeKey(c2);
        return (n0.contains("macan") || n0.contains("canho") || n0.contains("phong"))
                && (n1.contains("loai") || n1.contains("dichvu") || n1.contains("khoan") || n1.contains("malkt"))
                && (n2.contains("tien") || n2.contains("sotien"));
    }

    private static char detectCsvDelimiter(String line) {
        int commas = 0;
        int semis = 0;
        for (int i = 0; i < line.length(); i++) {
            char ch = line.charAt(i);
            if (ch == ',') commas++;
            else if (ch == ';') semis++;
        }
        return semis > commas ? ';' : ',';
    }

    private static List<String> splitCsvLine(String line, char delimiter) {
        List<String> result = new ArrayList<>();
        StringBuilder current = new StringBuilder();
        boolean inQuotes = false;
        for (int i = 0; i < line.length(); i++) {
            char c = line.charAt(i);
            if (c == '"') {
                if (inQuotes && i + 1 < line.length() && line.charAt(i + 1) == '"') {
                    current.append('"');
                    i++;
                } else {
                    inQuotes = !inQuotes;
                }
            } else if (c == delimiter && !inQuotes) {
                result.add(current.toString());
                current.setLength(0);
            } else {
                current.append(c);
            }
        }
        result.add(current.toString());
        return result;
    }

    private static Map<String, LoaiKhoanThu> buildUtilityTypeLookup(List<LoaiKhoanThu> utilityTypes) {
        Map<String, LoaiKhoanThu> map = new HashMap<>();
        for (LoaiKhoanThu l : utilityTypes) {
            map.put(normalizeKey(l.getMaLKT()), l);
            map.put(normalizeKey(l.getTenLKT()), l);
            if ("LKT_DIEN".equals(l.getMaLKT())) {
                map.put("dien", l);
                map.put("tiendien", l);
                map.put("tiendienthuho", l);
                map.put("electricity", l);
            } else if ("LKT_NUOC".equals(l.getMaLKT())) {
                map.put("nuoc", l);
                map.put("tiennuoc", l);
                map.put("tiennuocthuho", l);
                map.put("water", l);
            } else if ("LKT_INTERNET".equals(l.getMaLKT())) {
                map.put("internet", l);
                map.put("tieninternet", l);
                map.put("cuocinternet", l);
                map.put("mang", l);
            }
        }
        return map;
    }

    private static LoaiKhoanThu resolveUtilityType(String input, Map<String, LoaiKhoanThu> lookup) {
        return lookup.get(normalizeKey(input));
    }

    static BigDecimal parseAmount(String raw) {
        String cleaned = raw.trim()
                .replaceAll("(?i)(vnđ|vnd|đ)", "")
                .replaceAll("\\s+", "");
        if (cleaned.isEmpty()) {
            throw new IllegalArgumentException("Empty");
        }
        if (COMMA_THOUSANDS.matcher(cleaned).matches()) {
            cleaned = cleaned.replace(",", "");
        } else if (DOT_THOUSANDS.matcher(cleaned).matches()) {
            cleaned = cleaned.replace(".", "");
        }
        try {
            return new BigDecimal(cleaned);
        } catch (NumberFormatException e) {
            throw new IllegalArgumentException("Invalid number", e);
        }
    }

    private static String normalizeKey(String value) {
        if (value == null) {
            return "";
        }
        String decomposed = Normalizer.normalize(value.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D')
                .toLowerCase(Locale.ROOT);
        return decomposed.replaceAll("[\\s_\\-]+", "");
    }

    private static String escapeCsv(String v) {
        if (v.contains(",") || v.contains("\"") || v.contains("\n")) {
            return "\"" + v.replace("\"", "\"\"") + "\"";
        }
        return v;
    }

    private static String key(String maHGD, String maLKT) {
        return maHGD + "::" + maLKT;
    }

    private static BigDecimal nz(BigDecimal v) {
        return v != null ? v : BigDecimal.ZERO;
    }

    private static String blankToNull(String s) {
        if (s == null) return null;
        String trimmed = s.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
