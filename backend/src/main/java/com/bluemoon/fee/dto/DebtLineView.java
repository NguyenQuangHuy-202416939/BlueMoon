package com.bluemoon.fee.dto;

import java.math.BigDecimal;

/** Một dòng còn nợ (bắt buộc) của một hộ, dùng cho module Thu phí. */
public record DebtLineView(Long maKPT, String maTB, String maDT, String kyThu, String tenKhoan,
                           String moTa, BigDecimal thanhTien, BigDecimal daThanhToan) {
    public BigDecimal conNo() {
        return thanhTien.subtract(daThanhToan);
    }
}