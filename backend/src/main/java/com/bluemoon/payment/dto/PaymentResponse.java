package com.bluemoon.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PaymentResponse(String maTT, String maHGD, BigDecimal soTien, BigDecimal soTienPhi,
                              BigDecimal tongDongGop, String hinhThucTT, LocalDateTime ngayNop,
                              BigDecimal noConLaiSauThu, List<PaymentLineResponse> cacDong,
                              List<DongGopResponse> dongGop) {
}