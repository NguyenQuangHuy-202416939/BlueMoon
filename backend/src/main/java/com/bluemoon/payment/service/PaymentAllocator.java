package com.bluemoon.payment.service;

import com.bluemoon.common.exception.BusinessException;

import java.math.BigDecimal;
import java.text.NumberFormat;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

/**
 * Chia số tiền thu vào các dòng nợ. Hàm thuần: không đụng DB.
 * Danh sách dongNo PHẢI được sắp xếp sẵn theo thứ tự gạch (kỳ cũ nhất trước,
 * cùng kỳ thì theo ThuTuGachNo). Class này chỉ gạch lần lượt từ đầu danh sách.
 */
public final class PaymentAllocator {

    private PaymentAllocator() {}

    /** Một dòng còn nợ: conNo = ThanhTien - DaThanhToan. */
    public record DebtLine(Long maKPT, BigDecimal conNo) {}

    /** Số tiền gạch vào một dòng. */
    public record Allocation(Long maKPT, BigDecimal soTien) {}

    public static List<Allocation> allocate(List<DebtLine> dongNo, BigDecimal soTien) {
        if (soTien == null || soTien.signum() < 0) {
            throw new BusinessException("Số tiền thu không hợp lệ");
        }
        List<Allocation> result = new ArrayList<>();
        if (soTien.signum() == 0) {
            return result;
        }

        BigDecimal tongNo = BigDecimal.ZERO;
        for (DebtLine d : dongNo) {
            if (d.conNo().signum() > 0) {
                tongNo = tongNo.add(d.conNo());
            }
        }
        if (soTien.compareTo(tongNo) > 0) {
            throw new BusinessException("Số tiền thu vượt quá tổng nợ hiện tại ("
                    + formatTien(tongNo) + " đ). Không nhận đóng dư");
        }

        BigDecimal conLai = soTien;
        for (DebtLine d : dongNo) {
            if (conLai.signum() == 0) break;
            if (d.conNo().signum() <= 0) continue;
            BigDecimal gach = conLai.min(d.conNo());
            result.add(new Allocation(d.maKPT(), gach));
            conLai = conLai.subtract(gach);
        }
        return result;
    }

    private static String formatTien(BigDecimal v) {
        return NumberFormat.getInstance(Locale.of("vi", "VN")).format(v);
    }
}