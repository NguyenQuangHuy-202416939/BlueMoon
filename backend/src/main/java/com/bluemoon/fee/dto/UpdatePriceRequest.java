package com.bluemoon.fee.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record UpdatePriceRequest(
        @NotNull(message = "Đơn giá không được để trống")
        @DecimalMin(value = "0.01", message = "Đơn giá phải lớn hơn 0")
        @Digits(integer = 10, fraction = 2, message = "Đơn giá không hợp lệ")
        BigDecimal donGia) {}