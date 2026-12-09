package com.bluemoon.payment.dto;

import java.math.BigDecimal;

/** Một dòng nợ bị gạch bao nhiêu trong lần thu này. */
public record PaymentLineResponse(Long maKPT, String maTB, String kyThu, String tenKhoan, String moTa,
                                  BigDecimal conNoTruoc, BigDecimal soTienGach, BigDecimal conNoSau) {
}