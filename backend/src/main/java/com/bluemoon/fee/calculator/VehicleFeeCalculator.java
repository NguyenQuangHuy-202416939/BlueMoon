package com.bluemoon.fee.calculator;

import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.repository.KhoanPhaiThuRepository;
import com.bluemoon.fee.repository.ThongBaoThuRepository;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.ArrayList;
import java.util.List;

/**
 * Calculator #24: Tính phí gửi xe (THEO_PHUONG_TIEN).
 * Mỗi phương tiện đang gửi của hộ tạo ra 1 dòng KhoanPhaiThu gắn MaPhuongTien.
 * - Quy ước tính trọn tháng cho xe đăng ký trong tháng (ngày bắt đầu gửi <= ngày cuối kỳ).
 * - Nếu xe đăng ký giữa tháng trước SAU khi thông báo tháng trước đã phát hành (chưa được tính
 *   phí ở kỳ trước), khi phát hành thông báo tháng kế tiếp sẽ tự động bổ sung 1 dòng
 *   "Truy thu phí gửi xe (...) tháng MM/YYYY" để cộng bù minh bạch mà không làm sai lệch kỳ cũ.
 */
@Component
@RequiredArgsConstructor
public class VehicleFeeCalculator implements FeeCalculator {

    private static final String STATUS_DANG_GUI = "DANG_GUI";

    private final PhuongTienRepository phuongTienRepository;
    private final ThongBaoThuRepository thongBaoThuRepository;
    private final KhoanPhaiThuRepository khoanPhaiThuRepository;

    @Override
    public String cachTinh() {
        return "THEO_PHUONG_TIEN";
    }

    @Override
    public FeeLine tinh(HoDangOResponse ho, BigDecimal donGia) {
        return new FeeLine(BigDecimal.ZERO, donGia != null ? donGia : BigDecimal.ZERO, BigDecimal.ZERO);
    }

    @Override
    public List<FeeLine> tinhNhieu(HoDangOResponse ho, LoaiKhoanThu loai, BigDecimal donGia, DotThu dot) {
        if (ho == null || loai == null || donGia == null || donGia.signum() <= 0) {
            return List.of();
        }
        String loaiXe = mapLoaiXe(loai.getMaLKT());
        if (loaiXe == null) {
            return List.of();
        }

        YearMonth currentMonth = resolvePeriodMonth(dot);
        LocalDate endOfMonth = currentMonth != null ? currentMonth.atEndOfMonth() : null;
        YearMonth prevMonth = currentMonth != null ? currentMonth.minusMonths(1) : null;
        boolean hasPrevNotice = prevMonth != null
                && thongBaoThuRepository.existsByMaHGDAndDotThu_NamAndDotThu_Thang(
                        ho.maHGD(), prevMonth.getYear(), prevMonth.getMonthValue());

        BigDecimal unitPrice = donGia;
        BigDecimal lineAmount = unitPrice.setScale(0, RoundingMode.HALF_UP);

        List<PhuongTien> vehicles = phuongTienRepository
                .findByMaHGDAndLoaiXeAndTrangThaiOrderByMaPhuongTienAsc(ho.maHGD(), loaiXe, STATUS_DANG_GUI);

        List<FeeLine> result = new ArrayList<>();
        for (PhuongTien pt : vehicles) {
            if (endOfMonth != null && pt.getNgayBatDauGui() != null && pt.getNgayBatDauGui().isAfter(endOfMonth)) {
                continue;
            }

            // 1. Dòng phí gửi xe của kỳ hiện tại
            result.add(new FeeLine(
                    BigDecimal.ONE,
                    unitPrice,
                    lineAmount,
                    pt.getMaPhuongTien(),
                    pt.getBienSoXe()
            ));

            // 2. Tự động truy thu nếu xe bắt đầu gửi trong tháng trước sau khi kỳ trước đã lập thông báo
            if (hasPrevNotice
                    && pt.getNgayBatDauGui() != null
                    && YearMonth.from(pt.getNgayBatDauGui()).equals(prevMonth)
                    && !khoanPhaiThuRepository.existsByMaPhuongTienAndThongBaoThu_DotThu_NamAndThongBaoThu_DotThu_Thang(
                            pt.getMaPhuongTien(), prevMonth.getYear(), prevMonth.getMonthValue())) {
                String prevKyThu = String.format("%02d/%d", prevMonth.getMonthValue(), prevMonth.getYear());
                String moTaTruyThu = buildBackfillDescription(loai.getTenLKT(), pt.getBienSoXe(), prevKyThu);
                result.add(new FeeLine(
                        BigDecimal.ONE,
                        unitPrice,
                        lineAmount,
                        pt.getMaPhuongTien(),
                        pt.getBienSoXe(),
                        moTaTruyThu
                ));
            }
        }
        return result;
    }

    private static String buildBackfillDescription(String tenLKT, String bienSoXe, String prevKyThu) {
        String base = (tenLKT != null && !tenLKT.isBlank()) ? tenLKT.trim() : "Phí gửi xe";
        String lowerFirst = Character.toLowerCase(base.charAt(0)) + base.substring(1);
        String platePart = (bienSoXe != null && !bienSoXe.isBlank()) ? " (" + bienSoXe.trim() + ")" : "";
        return "Truy thu " + lowerFirst + platePart + " tháng " + prevKyThu;
    }

    private static String mapLoaiXe(String maLKT) {
        if (maLKT == null) {
            return null;
        }
        return switch (maLKT) {
            case "LKT_XEMAY" -> "XE_MAY";
            case "LKT_OTO" -> "O_TO";
            default -> null;
        };
    }

    private static YearMonth resolvePeriodMonth(DotThu dot) {
        if (dot == null || dot.getNam() == null || dot.getThang() == null) {
            return null;
        }
        return YearMonth.of(dot.getNam(), dot.getThang());
    }
}
