package com.bluemoon.payment.dto;

import java.math.BigDecimal;

public record DebtLineResponse(Long maKPT, String maTB, String maDT, String kyThu, String tenKhoan,
                               String moTa, BigDecimal thanhTien, BigDecimal daThanhToan, BigDecimal conNo) {
}