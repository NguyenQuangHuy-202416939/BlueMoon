package com.bluemoon.vehicle.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;

public record PhuongTienCreateRequest(
        @NotBlank(message = "Mã hộ gia đình không được để trống")
        @Size(max = 20, message = "Mã hộ gia đình tối đa 20 ký tự")
        String maHGD,

        @NotBlank(message = "Biển số xe không được để trống")
        @Size(max = 20, message = "Biển số xe tối đa 20 ký tự")
        String bienSoXe,

        @NotBlank(message = "Loại xe không được để trống")
        String loaiXe,

        @NotNull(message = "Ngày bắt đầu gửi không được để trống")
        LocalDate ngayBatDauGui
) {}
