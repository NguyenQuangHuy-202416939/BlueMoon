package com.bluemoon.fee.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.LocalDate;

public record CreateCampaignRequest(
        @NotBlank(message = "Tên đợt đóng góp không được để trống")
        @Size(max = 150, message = "Tên đợt tối đa 150 ký tự")
        String tenDotThu,
        @NotBlank(message = "Phải chọn quỹ") String maLKT,
        @NotNull(message = "Ngày bắt đầu không được để trống") LocalDate ngayBatDau,
        @NotNull(message = "Hạn đóng góp không được để trống") LocalDate hanNop) {}