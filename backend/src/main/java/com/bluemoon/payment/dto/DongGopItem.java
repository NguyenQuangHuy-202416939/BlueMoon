package com.bluemoon.payment.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

import java.math.BigDecimal;

public record DongGopItem(
        @NotBlank(message = "Thiếu mã đợt đóng góp") String maDT,
        @NotNull(message = "Thiếu số tiền góp") @Positive(message = "Số tiền góp phải lớn hơn 0") BigDecimal soTien) {
}