package com.bluemoon.fee.calculator;

import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.resident.dto.HoDangOResponse;
import com.bluemoon.vehicle.entity.PhuongTien;
import com.bluemoon.vehicle.repository.PhuongTienRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.YearMonth;
import java.util.List;

/**
 * Calculator #24: Tính phí gửi xe (THEO_PHUONG_TIEN).
 * Mỗi phương tiện đang gửi của hộ tạo ra 1 dòng KhoanPhaiThu gắn MaPhuongTien.
 * Quy ước: xe đăng ký trong tháng (ngày bắt đầu gửi <= ngày cuối kỳ) được tính cả tháng.
 */
@Component
@RequiredArgsConstructor
public class VehicleFeeCalculator implements FeeCalculator {

    private static final String STATUS_DANG_GUI = "DANG_GUI";

    private final PhuongTienRepository phuongTienRepository;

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

        LocalDate endOfMonth = resolveEndOfPeriod(dot);
        BigDecimal unitPrice = donGia;
        BigDecimal lineAmount = unitPrice.setScale(0, RoundingMode.HALF_UP);

        List<PhuongTien> vehicles = phuongTienRepository
                .findByMaHGDAndLoaiXeAndTrangThaiOrderByMaPhuongTienAsc(ho.maHGD(), loaiXe, STATUS_DANG_GUI);

        return vehicles.stream()
                .filter(pt -> endOfMonth == null
                        || pt.getNgayBatDauGui() == null
                        || !pt.getNgayBatDauGui().isAfter(endOfMonth))
                .map(pt -> new FeeLine(
                        BigDecimal.ONE,
                        unitPrice,
                        lineAmount,
                        pt.getMaPhuongTien(),
                        pt.getBienSoXe()
                ))
                .toList();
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

    private static LocalDate resolveEndOfPeriod(DotThu dot) {
        if (dot == null || dot.getNam() == null || dot.getThang() == null) {
            return null;
        }
        return YearMonth.of(dot.getNam(), dot.getThang()).atEndOfMonth();
    }
}
