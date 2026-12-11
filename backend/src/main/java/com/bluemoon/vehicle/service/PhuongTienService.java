package com.bluemoon.vehicle.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.common.util.ExcelExporter;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.resident.dto.HoInfoResponse;
import com.bluemoon.resident.service.HoGiaDinhQueryService;
import com.bluemoon.vehicle.dto.PhuongTienCreateRequest;
import com.bluemoon.vehicle.dto.PhuongTienResponse;
import com.bluemoon.vehicle.dto.PhuongTienUpdateRequest;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.text.Normalizer;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class PhuongTienService {

    public static final String STATUS_DANG_GUI = "DANG_GUI";
    public static final String STATUS_NGUNG_GUI = "NGUNG_GUI";

    private static final Set<String> VALID_TYPES = Set.of("XE_MAY", "O_TO");
    private static final Set<String> VALID_STATUSES = Set.of(STATUS_DANG_GUI, STATUS_NGUNG_GUI);
    private static final Pattern CODE_PATTERN = Pattern.compile("^PT(\\d+)$");

    private static final Comparator<Integer> NULLS_LAST_INT = Comparator.nullsLast(Comparator.naturalOrder());
    private static final Comparator<String> NULLS_LAST_STR = Comparator.nullsLast(Comparator.naturalOrder());

    private final PhuongTienRepository phuongTienRepository;
    private final HoGiaDinhQueryService hoGiaDinhQueryService;

    @Transactional(readOnly = true)
    public List<HoDangOResponse> listActiveHouseholds() {
        return hoGiaDinhQueryService.findAllHoDangO();
    }

    @Transactional(readOnly = true)
    public List<PhuongTienResponse> search(String keyword, String maHGD, String loaiXe, String trangThai) {
        String cleanMaHGD = blankToNull(maHGD);
        String cleanLoaiXe = blankToNull(loaiXe) != null ? validateLoaiXe(loaiXe) : null;
        String cleanTrangThai = blankToNull(trangThai) != null ? validateTrangThai(trangThai) : null;

        String rawKeyword = blankToNull(keyword);
        String kwText = rawKeyword != null ? normalizeText(rawKeyword) : null;
        String kwPlate = rawKeyword != null ? normalizeBienSo(rawKeyword) : null;

        List<PhuongTien> candidates = phuongTienRepository.findAll().stream()
                .filter(pt -> cleanMaHGD == null || cleanMaHGD.equalsIgnoreCase(pt.getMaHGD()))
                .filter(pt -> cleanLoaiXe == null || cleanLoaiXe.equalsIgnoreCase(pt.getLoaiXe()))
                .filter(pt -> cleanTrangThai == null || cleanTrangThai.equalsIgnoreCase(pt.getTrangThai()))
                .toList();

        if (candidates.isEmpty()) {
            return List.of();
        }

        Map<String, HoInfoResponse> hoMap = buildHouseholdMap(candidates);

        return candidates.stream()
                .map(pt -> PhuongTienResponse.from(pt, hoMap.get(pt.getMaHGD())))
                .filter(r -> matchesKeyword(r, kwText, kwPlate))
                .sorted(Comparator
                        .comparing((PhuongTienResponse r) -> !STATUS_DANG_GUI.equals(r.trangThai()))
                        .thenComparing(PhuongTienResponse::tang, NULLS_LAST_INT)
                        .thenComparing(PhuongTienResponse::soCanHo, NULLS_LAST_STR)
                        .thenComparing(PhuongTienResponse::maPhuongTien, NULLS_LAST_STR))
                .toList();
    }

    @Transactional(readOnly = true)
    public PhuongTienResponse getById(String maPhuongTien) {
        PhuongTien pt = findOrThrow(maPhuongTien);
        return PhuongTienResponse.from(pt, safeFindHo(pt.getMaHGD()));
    }

    @Transactional
    public PhuongTienResponse create(PhuongTienCreateRequest request) {
        String maHGD = request.maHGD().trim();
        HoInfoResponse ho = hoGiaDinhQueryService.findHoByMaHGD(maHGD);
        if (!"DANG_O".equals(ho.trangThai())) {
            throw new BusinessException("Chỉ được đăng ký phương tiện mới cho hộ gia đình đang ở");
        }

        String loaiXe = validateLoaiXe(request.loaiXe());
        String formattedPlate = formatBienSo(request.bienSoXe());
        String normalizedPlate = normalizeBienSo(formattedPlate);
        if (normalizedPlate.isEmpty()) {
            throw new BusinessException("Biển số xe không hợp lệ");
        }

        ensurePlateNotActive(normalizedPlate, formattedPlate, null);

        PhuongTien pt = new PhuongTien();
        pt.setMaPhuongTien(generateMaPhuongTien());
        pt.setMaHGD(ho.maHGD());
        pt.setBienSoXe(formattedPlate);
        pt.setLoaiXe(loaiXe);
        pt.setNgayDangKy(LocalDate.now());
        pt.setNgayBatDauGui(request.ngayBatDauGui());
        pt.setNgayKetThucGui(null);
        pt.setTrangThai(STATUS_DANG_GUI);

        PhuongTien saved = phuongTienRepository.save(pt);
        return PhuongTienResponse.from(saved, ho);
    }

    @Transactional
    public PhuongTienResponse update(String maPhuongTien, PhuongTienUpdateRequest request) {
        PhuongTien pt = findOrThrow(maPhuongTien);
        if (!STATUS_DANG_GUI.equals(pt.getTrangThai())) {
            throw new BusinessException("Phương tiện đã ngừng gửi, không thể chỉnh sửa thông tin");
        }

        HoInfoResponse ho;
        String requestedMaHGD = blankToNull(request.maHGD());
        if (requestedMaHGD != null && !requestedMaHGD.equalsIgnoreCase(pt.getMaHGD())) {
            ho = hoGiaDinhQueryService.findHoByMaHGD(requestedMaHGD);
            if (!"DANG_O".equals(ho.trangThai())) {
                throw new BusinessException("Chỉ được chuyển phương tiện sang hộ gia đình đang ở");
            }
            pt.setMaHGD(ho.maHGD());
        } else {
            ho = safeFindHo(pt.getMaHGD());
        }

        String loaiXe = validateLoaiXe(request.loaiXe());
        String formattedPlate = formatBienSo(request.bienSoXe());
        String normalizedPlate = normalizeBienSo(formattedPlate);
        if (normalizedPlate.isEmpty()) {
            throw new BusinessException("Biển số xe không hợp lệ");
        }

        ensurePlateNotActive(normalizedPlate, formattedPlate, pt.getMaPhuongTien());

        pt.setBienSoXe(formattedPlate);
        pt.setLoaiXe(loaiXe);
        pt.setNgayBatDauGui(request.ngayBatDauGui());

        PhuongTien saved = phuongTienRepository.save(pt);
        return PhuongTienResponse.from(saved, ho);
    }

    @Transactional
    public PhuongTienResponse stop(String maPhuongTien, LocalDate ngayKetThucGui) {
        PhuongTien pt = findOrThrow(maPhuongTien);
        if (!STATUS_DANG_GUI.equals(pt.getTrangThai())) {
            throw new BusinessException("Phương tiện này đã ngừng gửi trước đó");
        }

        LocalDate endDate = ngayKetThucGui != null ? ngayKetThucGui : LocalDate.now();
        if (endDate.isBefore(pt.getNgayBatDauGui())) {
            throw new BusinessException("Ngày kết thúc gửi không được nhỏ hơn ngày bắt đầu gửi");
        }

        pt.setNgayKetThucGui(endDate);
        pt.setTrangThai(STATUS_NGUNG_GUI);

        PhuongTien saved = phuongTienRepository.save(pt);
        return PhuongTienResponse.from(saved, safeFindHo(saved.getMaHGD()));
    }

    @Transactional(readOnly = true)
    public byte[] exportExcel(String keyword, String maHGD, String loaiXe, String trangThai) {
        List<PhuongTienResponse> list = search(keyword, maHGD, loaiXe, trangThai);

        List<String> headers = List.of(
                "STT",
                "Mã phương tiện",
                "Biển số xe",
                "Loại xe",
                "Số căn hộ",
                "Tầng",
                "Mã hộ",
                "Tên hộ gia đình",
                "Chủ hộ",
                "Số điện thoại",
                "Ngày đăng ký",
                "Ngày bắt đầu gửi",
                "Ngày kết thúc gửi",
                "Trạng thái"
        );

        List<List<Object>> rows = new ArrayList<>();
        int stt = 1;
        for (PhuongTienResponse r : list) {
            rows.add(Arrays.asList(
                    stt++,
                    r.maPhuongTien(),
                    r.bienSoXe(),
                    nhanLoaiXe(r.loaiXe()),
                    r.soCanHo(),
                    r.tang(),
                    r.maHGD(),
                    r.tenHo(),
                    r.tenChuHo(),
                    r.soDienThoaiChuHo(),
                    r.ngayDangKy(),
                    r.ngayBatDauGui(),
                    r.ngayKetThucGui(),
                    nhanTrangThai(r.trangThai())
            ));
        }

        return ExcelExporter.export("Phương tiện", headers, rows);
    }

    private void ensurePlateNotActive(String normalizedPlate, String displayPlate, String excludeMaPhuongTien) {
        List<PhuongTien> activeVehicles = phuongTienRepository.findByTrangThai(STATUS_DANG_GUI);
        for (PhuongTien existing : activeVehicles) {
            if (excludeMaPhuongTien != null && excludeMaPhuongTien.equals(existing.getMaPhuongTien())) {
                continue;
            }
            if (normalizeBienSo(existing.getBienSoXe()).equals(normalizedPlate)) {
                throw new BusinessException(
                        "Biển số " + displayPlate + " hiện đang được gửi tại hộ " + existing.getMaHGD()
                );
            }
        }
    }

    private PhuongTien findOrThrow(String maPhuongTien) {
        String cleanId = maPhuongTien == null ? "" : maPhuongTien.trim();
        return phuongTienRepository.findById(cleanId)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phương tiện: " + cleanId));
    }

    private Map<String, HoInfoResponse> buildHouseholdMap(List<PhuongTien> vehicles) {
        Map<String, HoInfoResponse> map = new HashMap<>();
        for (HoDangOResponse h : hoGiaDinhQueryService.findAllHoDangO()) {
            map.put(h.maHGD(), new HoInfoResponse(
                    h.maHGD(),
                    h.tenHo(),
                    "DANG_O",
                    h.maCanHo(),
                    h.soCanHo(),
                    h.tang(),
                    h.dienTich(),
                    h.tenChuHo(),
                    h.soDienThoaiChuHo()
            ));
        }
        for (PhuongTien pt : vehicles) {
            if (pt.getMaHGD() != null && !map.containsKey(pt.getMaHGD())) {
                HoInfoResponse info = safeFindHo(pt.getMaHGD());
                if (info != null) {
                    map.put(pt.getMaHGD(), info);
                }
            }
        }
        return map;
    }

    private HoInfoResponse safeFindHo(String maHGD) {
        if (maHGD == null || maHGD.isBlank()) {
            return null;
        }
        try {
            return hoGiaDinhQueryService.findHoByMaHGD(maHGD);
        } catch (NotFoundException ex) {
            return null;
        }
    }

    private String generateMaPhuongTien() {
        int max = 0;
        for (PhuongTien pt : phuongTienRepository.findAll()) {
            if (pt.getMaPhuongTien() == null) {
                continue;
            }
            Matcher matcher = CODE_PATTERN.matcher(pt.getMaPhuongTien().trim().toUpperCase(Locale.ROOT));
            if (matcher.matches()) {
                try {
                    int num = Integer.parseInt(matcher.group(1));
                    if (num > max) {
                        max = num;
                    }
                } catch (NumberFormatException ignored) {
                    // bỏ qua mã không nằm trong phạm vi int
                }
            }
        }
        int next = max + 1;
        String candidate = formatCode(next);
        while (phuongTienRepository.existsById(candidate)) {
            next++;
            candidate = formatCode(next);
        }
        return candidate;
    }

    private static String formatCode(int number) {
        return number < 1000 ? String.format("PT%03d", number) : "PT" + number;
    }

    private static boolean matchesKeyword(PhuongTienResponse r, String kwText, String kwPlate) {
        if (kwText == null) {
            return true;
        }
        if (containsNormalized(r.bienSoXe(), kwText)) {
            return true;
        }
        if (kwPlate != null && !kwPlate.isEmpty() && normalizeBienSo(r.bienSoXe()).contains(kwPlate)) {
            return true;
        }
        return containsNormalized(r.maPhuongTien(), kwText)
                || containsNormalized(r.maHGD(), kwText)
                || containsNormalized(r.maCanHo(), kwText)
                || containsNormalized(r.soCanHo(), kwText)
                || containsNormalized(r.tenHo(), kwText)
                || containsNormalized(r.tenChuHo(), kwText)
                || containsNormalized(r.soDienThoaiChuHo(), kwText);
    }

    private static boolean containsNormalized(String value, String normalizedKeyword) {
        return value != null && normalizeText(value).contains(normalizedKeyword);
    }

    static String normalizeText(String input) {
        String decomposed = Normalizer.normalize(input.trim(), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "")
                .replace('đ', 'd')
                .replace('Đ', 'D');
        return decomposed.toLowerCase(Locale.ROOT);
    }

    static String formatBienSo(String raw) {
        return raw.trim().replaceAll("\\s+", " ").toUpperCase(Locale.ROOT);
    }

    static String normalizeBienSo(String raw) {
        if (raw == null) {
            return "";
        }
        return raw.replaceAll("[\\s.\\-_]", "").toUpperCase(Locale.ROOT);
    }

    private static String validateLoaiXe(String raw) {
        String clean = raw == null ? "" : raw.trim().toUpperCase(Locale.ROOT);
        if (!VALID_TYPES.contains(clean)) {
            throw new BusinessException("Loại xe không hợp lệ. Chỉ chấp nhận: XE_MAY hoặc O_TO");
        }
        return clean;
    }

    private static String validateTrangThai(String raw) {
        String clean = raw == null ? "" : raw.trim().toUpperCase(Locale.ROOT);
        if (!VALID_STATUSES.contains(clean)) {
            throw new BusinessException("Trạng thái phương tiện không hợp lệ. Chỉ chấp nhận: DANG_GUI hoặc NGUNG_GUI");
        }
        return clean;
    }

    private static String nhanLoaiXe(String loaiXe) {
        if (loaiXe == null) {
            return "";
        }
        return switch (loaiXe) {
            case "XE_MAY" -> "Xe máy";
            case "O_TO" -> "Ô tô";
            default -> loaiXe;
        };
    }

    private static String nhanTrangThai(String trangThai) {
        if (trangThai == null) {
            return "";
        }
        return switch (trangThai) {
            case STATUS_DANG_GUI -> "Đang gửi";
            case STATUS_NGUNG_GUI -> "Ngừng gửi";
            default -> trangThai;
        };
    }

    private static String blankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
