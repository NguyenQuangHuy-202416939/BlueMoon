package com.bluemoon.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record PreviewPaymentRequest(
        @NotBlank(message = "Thiếu mã hộ") String maHGD,
        @NotNull(message = "Thiếu số tiền") @Positive(message = "Số tiền phải lớn hơn 0") BigDecimal soTienPhi) {
}