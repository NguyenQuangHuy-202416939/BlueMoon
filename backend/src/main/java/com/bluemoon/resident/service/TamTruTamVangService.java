package com.bluemoon.resident.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.common.exception.NotFoundException;
import com.bluemoon.common.util.ExcelExporter;
import com.bluemoon.resident.dto.TamTruTamVangRequest;
import com.bluemoon.resident.dto.TamTruTamVangResponse;
import com.bluemoon.resident.entity.CanHo;
import com.bluemoon.resident.entity.NhanKhau;
import com.bluemoon.resident.entity.TamTruTamVang;
import com.bluemoon.resident.repository.CanHoRepository;
import com.bluemoon.resident.repository.HoGiaDinhRepository;
import com.bluemoon.resident.repository.NhanKhauRepository;
import com.bluemoon.resident.repository.TamTruTamVangRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.regex.Pattern;

@Service
@RequiredArgsConstructor
public class TamTruTamVangService {

    private static final Set<String> VALID_TYPES = Set.of("TAM_TRU", "TAM_VANG");
    private static final Set<String> VALID_STATUSES = Set.of("HIEU_LUC", "HET_HAN", "DA_HUY");

    private final TamTruTamVangRepository tamTruTamVangRepository;
    private final NhanKhauRepository nhanKhauRepository;
    private final CuDanService cuDanService;
    private final CanHoRepository canHoRepository;
    private final HoGiaDinhRepository hoGiaDinhRepository;

    @Transactional(readOnly = true)
    public List<TamTruTamVangResponse> search(String loaiKhaiBao, String trangThai, String keyword) {
        String typeFilter = (loaiKhaiBao != null && !loaiKhaiBao.isBlank()) ? loaiKhaiBao.trim().toUpperCase() : null;
        String statusFilter = (trangThai != null && !trangThai.isBlank()) ? trangThai.trim().toUpperCase() : null;

        return tamTruTamVangRepository.searchTamTruTamVang(typeFilter, statusFilter, keyword, LocalDate.now()).stream()
                .map(TamTruTamVangResponse::from)
                .toList();
    }

    @Transactional
    public TamTruTamVangResponse create(TamTruTamVangRequest request) {
        String loai = request.loaiKhaiBao().trim().toUpperCase();
        if (!VALID_TYPES.contains(loai)) {
            throw new BusinessException("Loại khai báo chỉ chấp nhận TAM_TRU hoặc TAM_VANG");
        }
        if (request.ngayKetThuc().isBefore(request.ngayBatDau())) {
            throw new BusinessException("Ngày kết thúc không được nhỏ hơn ngày bắt đầu");
        }

        CanHo targetCanHo = null;
        if ("TAM_TRU".equals(loai)) {
            targetCanHo = resolveTargetCanHo(request.maCanHo(), request.diaChiLienQuan());
            if (targetCanHo != null && "NGUNG_SU_DUNG".equals(targetCanHo.getTrangThai())) {
                throw new BusinessException("Căn hộ " + targetCanHo.getSoCanHo()
                        + " đã ngừng sử dụng, không thể khai báo tạm trú");
            }
        }

        NhanKhau nhanKhau;
        if (request.maCuDan() != null && !request.maCuDan().isBlank()) {
            nhanKhau = cuDanService.findNhanKhauOrThrow(request.maCuDan().trim());
        } else if ("TAM_TRU".equals(loai)) {
            // Người từ nơi khác đến tạm trú lần đầu -> tạo hồ sơ NhanKhau nếu chưa có
            if (request.hoTen() == null || request.hoTen().isBlank()
                    || request.ngaySinh() == null || request.gioiTinh() == null || request.gioiTinh().isBlank()) {
                throw new BusinessException("Khai báo tạm trú cho người mới cần nhập đủ: họ tên, ngày sinh, giới tính");
            }
            String soCCCD = normalizeBlankToNull(request.soCCCD());
            if (soCCCD != null && nhanKhauRepository.existsBySoCCCD(soCCCD)) {
                nhanKhau = nhanKhauRepository.findBySoCCCD(soCCCD).orElseThrow();
            } else {
                NhanKhau newNk = new NhanKhau();
                newNk.setMaCuDan(cuDanService.generateCode("CD"));
                newNk.setHoTen(request.hoTen().trim());
                newNk.setNgaySinh(request.ngaySinh());
                newNk.setGioiTinh(request.gioiTinh().trim());
                newNk.setSoCCCD(soCCCD);
                newNk.setSoDienThoai(normalizeBlankToNull(request.soDienThoai()));
                nhanKhau = nhanKhauRepository.save(newNk);
            }
        } else {
            throw new BusinessException("Khai báo tạm vắng bắt buộc chọn mã cư dân hiện hữu");
        }

        TamTruTamVang khaiBao = new TamTruTamVang();
        khaiBao.setNhanKhau(nhanKhau);
        khaiBao.setLoaiKhaiBao(loai);
        khaiBao.setNgayBatDau(request.ngayBatDau());
        khaiBao.setNgayKetThuc(request.ngayKetThuc());
        khaiBao.setDiaChiLienQuan(request.diaChiLienQuan().trim());
        khaiBao.setLyDo(request.lyDo().trim());
        khaiBao.setTrangThai("HIEU_LUC"); // chỉ DA_HUY mới có nghĩa trong DB; trạng thái thật tính từ ngày

        TamTruTamVang saved = tamTruTamVangRepository.save(khaiBao);
        if ("TAM_TRU".equals(loai) && targetCanHo != null) {
            syncApartmentStatusForTamTru(targetCanHo, saved);
        }

        return TamTruTamVangResponse.from(saved);
    }

    @Transactional
    public TamTruTamVangResponse updateStatus(Long maKhaiBao, String newStatus) {
        if (newStatus == null || newStatus.isBlank()) {
            throw new BusinessException("Trạng thái mới không được để trống");
        }
        String status = newStatus.trim().toUpperCase();
        if (!VALID_STATUSES.contains(status)) {
            throw new BusinessException("Trạng thái khai báo không hợp lệ. Chỉ chấp nhận: " + VALID_STATUSES);
        }

        TamTruTamVang khaiBao = tamTruTamVangRepository.findById(maKhaiBao)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu khai báo tạm trú/tạm vắng #" + maKhaiBao));

        khaiBao.setTrangThai(status);
        TamTruTamVang saved = tamTruTamVangRepository.save(khaiBao);
        if ("TAM_TRU".equals(saved.getLoaiKhaiBao())) {
            CanHo canHo = resolveCanHoFromAddress(saved.getDiaChiLienQuan());
            if (canHo != null) {
                syncApartmentStatusForTamTru(canHo, saved);
            }
        }
        return TamTruTamVangResponse.from(saved);
    }

    /**
     * Sửa ngày kết thúc: rút ngắn khi người dân về sớm, hoặc gia hạn.
     * Phiếu đã hủy thì không sửa. Trạng thái HIEU_LUC/HET_HAN tự tính lại từ ngày mới.
     */
    @Transactional
    public TamTruTamVangResponse updateEndDate(Long maKhaiBao, LocalDate ngayKetThucMoi) {
        TamTruTamVang khaiBao = tamTruTamVangRepository.findById(maKhaiBao)
                .orElseThrow(() -> new NotFoundException("Không tìm thấy phiếu khai báo tạm trú/tạm vắng #" + maKhaiBao));

        if ("DA_HUY".equals(khaiBao.getTrangThai())) {
            throw new BusinessException("Phiếu đã hủy, không thể sửa ngày kết thúc");
        }
        if (ngayKetThucMoi.isBefore(khaiBao.getNgayBatDau())) {
            throw new BusinessException("Ngày kết thúc không được nhỏ hơn ngày bắt đầu");
        }

        khaiBao.setNgayKetThuc(ngayKetThucMoi);
        TamTruTamVang saved = tamTruTamVangRepository.save(khaiBao);
        if ("TAM_TRU".equals(saved.getLoaiKhaiBao())) {
            CanHo canHo = resolveCanHoFromAddress(saved.getDiaChiLienQuan());
            if (canHo != null) {
                syncApartmentStatusForTamTru(canHo, saved);
            }
        }
        return TamTruTamVangResponse.from(saved);
    }

    private CanHo resolveTargetCanHo(String maCanHo, String diaChiLienQuan) {
        String cleanMa = normalizeBlankToNull(maCanHo);
        if (cleanMa != null) {
            return canHoRepository.findById(cleanMa.toUpperCase())
                    .orElseThrow(() -> new NotFoundException("Không tìm thấy căn hộ: " + cleanMa));
        }
        return resolveCanHoFromAddress(diaChiLienQuan);
    }

    private CanHo resolveCanHoFromAddress(String diaChiLienQuan) {
        String cleanAddr = normalizeBlankToNull(diaChiLienQuan);
        if (cleanAddr == null) {
            return null;
        }
        List<CanHo> all = canHoRepository.findAll();
        if (all.isEmpty()) {
            return null;
        }
        List<CanHo> byMaDesc = all.stream()
                .sorted(Comparator.comparingInt((CanHo c) -> c.getMaCanHo().length()).reversed())
                .toList();
        for (CanHo c : byMaDesc) {
            if (matchesToken(cleanAddr, c.getMaCanHo())) {
                return c;
            }
        }
        List<CanHo> bySoDesc = all.stream()
                .sorted(Comparator.comparingInt((CanHo c) -> c.getSoCanHo().length()).reversed())
                .toList();
        for (CanHo c : bySoDesc) {
            if (cleanAddr.equalsIgnoreCase(c.getSoCanHo()) || matchesRoomPrefix(cleanAddr, c.getSoCanHo())) {
                return c;
            }
        }
        return null;
    }

    private void syncApartmentStatusForTamTru(CanHo canHo, TamTruTamVang changedRecord) {
        LocalDate homNay = LocalDate.now();
        String effectiveStatus = changedRecord.tinhTrangThai(homNay);
        if ("HIEU_LUC".equals(effectiveStatus)) {
            if ("TRONG".equals(canHo.getTrangThai())) {
                canHo.setTrangThai("DANG_O");
                canHoRepository.save(canHo);
            }
        } else if ("DANG_O".equals(canHo.getTrangThai())) {
            boolean hasActiveHousehold = hoGiaDinhRepository
                    .findFirstByCanHo_MaCanHoAndTrangThai(canHo.getMaCanHo(), "DANG_O")
                    .isPresent();
            if (hasActiveHousehold) {
                return;
            }
            List<TamTruTamVang> activeTamTrus = tamTruTamVangRepository
                    .searchTamTruTamVang("TAM_TRU", "HIEU_LUC", null, homNay);
            boolean hasOtherActiveTamTru = activeTamTrus.stream()
                    .filter(r -> !r.getMaKhaiBao().equals(changedRecord.getMaKhaiBao()))
                    .anyMatch(r -> matchesCanHo(r.getDiaChiLienQuan(), canHo));
            if (!hasOtherActiveTamTru) {
                canHo.setTrangThai("TRONG");
                canHoRepository.save(canHo);
            }
        }
    }

    private boolean matchesCanHo(String diaChiLienQuan, CanHo canHo) {
        String cleanAddr = normalizeBlankToNull(diaChiLienQuan);
        if (cleanAddr == null) {
            return false;
        }
        return matchesToken(cleanAddr, canHo.getMaCanHo())
                || cleanAddr.equalsIgnoreCase(canHo.getSoCanHo())
                || matchesRoomPrefix(cleanAddr, canHo.getSoCanHo());
    }

    private static boolean matchesToken(String text, String token) {
        if (token == null || token.isBlank()) {
            return false;
        }
        Pattern pattern = Pattern.compile("(?i)(?<![A-Za-z0-9])" + Pattern.quote(token) + "(?![A-Za-z0-9])");
        return pattern.matcher(text).find();
    }

    private static boolean matchesRoomPrefix(String text, String soCanHo) {
        if (soCanHo == null || soCanHo.isBlank()) {
            return false;
        }
        Pattern pattern = Pattern.compile(
                "(?iu)(?:phòng|phong|căn\\s*hộ|can\\s*ho|căn|can|p\\.?)[\\s:\\-]*"
                        + Pattern.quote(soCanHo) + "(?![A-Za-z0-9])");
        return pattern.matcher(text).find();
    }

    private String normalizeBlankToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    /** Xuất danh sách tạm trú/tạm vắng ra Excel, cùng bộ lọc với search(). Trạng thái đã tính từ ngày. */
    @Transactional(readOnly = true)
    public byte[] exportExcel(String loaiKhaiBao, String trangThai, String keyword) {
        List<TamTruTamVangResponse> list = search(loaiKhaiBao, trangThai, keyword);

        List<String> headers = List.of("STT", "Mã cư dân", "Họ tên", "Số CCCD", "Số điện thoại",
                "Loại khai báo", "Từ ngày", "Đến ngày", "Địa chỉ liên quan", "Lý do", "Trạng thái");

        List<List<Object>> rows = new ArrayList<>();
        int stt = 1;
        for (TamTruTamVangResponse r : list) {
            rows.add(Arrays.asList(stt++, r.maCuDan(), r.hoTen(), r.soCCCD(), r.soDienThoai(),
                    nhanLoai(r.loaiKhaiBao()), r.ngayBatDau(), r.ngayKetThuc(),
                    r.diaChiLienQuan(), r.lyDo(), nhanTrangThai(r.trangThai())));
        }
        return ExcelExporter.export("Tạm trú - tạm vắng", headers, rows);
    }

    private String nhanLoai(String loai) {
        return switch (loai) {
            case "TAM_TRU" -> "Tạm trú";
            case "TAM_VANG" -> "Tạm vắng";
            default -> loai;
        };
    }

    private String nhanTrangThai(String trangThai) {
        return switch (trangThai) {
            case "HIEU_LUC" -> "Hiệu lực";
            case "HET_HAN" -> "Hết hạn";
            case "DA_HUY" -> "Đã hủy";
            default -> trangThai;
        };
    }
}