package com.bluemoon.fee.calculator;

import com.bluemoon.fee.entity.DotThu;
import com.bluemoon.fee.entity.LoaiKhoanThu;
import com.bluemoon.fee.entity.ThuHoHangThang;
import com.bluemoon.fee.repository.ThuHoHangThangRepository;
import com.bluemoon.resident.dto.HoDangOResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.List;
import java.util.Optional;

/**
 * Calculator cho khoản thu hộ hàng tháng (THU_HO: điện, nước, internet...).
 * Nếu đã nhập số tiền thu hộ cho (MaDT, MaHGD, MaLKT) trước khi phát hành thông báo,
 * luồng generate() tự động tạo dòng KhoanPhaiThu tương ứng.
 */
@Component
@RequiredArgsConstructor
public class UtilityFeeCalculator implements FeeCalculator {

    private final ThuHoHangThangRepository thuHoHangThangRepository;

    @Override
    public String cachTinh() {
        return "THU_HO";
    }

    @Override
    public FeeLine tinh(HoDangOResponse ho, BigDecimal donGia) {
        return new FeeLine(BigDecimal.ZERO, BigDecimal.ZERO, BigDecimal.ZERO);
    }

    @Override
    public List<FeeLine> tinhNhieu(HoDangOResponse ho, LoaiKhoanThu loai, BigDecimal donGia, DotThu dot) {
        if (ho == null || loai == null || dot == null || dot.getMaDT() == null) {
            return List.of();
        }
        Optional<ThuHoHangThang> entryOpt = thuHoHangThangRepository
                .findByDotThu_MaDTAndMaHGDAndLoaiKhoanThu_MaLKT(dot.getMaDT(), ho.maHGD(), loai.getMaLKT());
        if (entryOpt.isEmpty()) {
            return List.of();
        }
        ThuHoHangThang entry = entryOpt.get();
        BigDecimal soTien = entry.getSoTien();
        if (soTien == null || soTien.signum() <= 0) {
            return List.of();
        }
        BigDecimal amount = soTien.setScale(0, RoundingMode.HALF_UP);
        return List.of(new FeeLine(BigDecimal.ONE, amount, amount, null, entry.getGhiChu()));
    }
}
