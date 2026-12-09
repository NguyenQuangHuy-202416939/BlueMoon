package com.bluemoon.payment.dto;

import java.math.BigDecimal;
import java.util.List;

public record PaymentPreviewResponse(String maHGD, BigDecimal soTienPhi, BigDecimal tongNoTruoc,
                                     BigDecimal tongNoSau, List<PaymentLineResponse> cacDong) {
}