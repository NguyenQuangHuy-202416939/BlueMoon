package com.bluemoon.fee.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record CreatePeriodRequest(
        @NotNull(message = "Tháng không được để trống")
        @Min(value = 1, message = "Tháng phải từ 1 đến 12") @Max(value = 12, message = "Tháng phải từ 1 đến 12")
        Integer thang,
        @NotNull(message = "Năm không được để trống")
        @Min(value = 2020, message = "Năm không hợp lệ") @Max(value = 2100, message = "Năm không hợp lệ")
        Integer nam,
        @NotNull(message = "Ngày bắt đầu không được để trống") LocalDate ngayBatDau,
        @NotNull(message = "Hạn nộp không được để trống") LocalDate hanNop) {}