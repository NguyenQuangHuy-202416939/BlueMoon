package com.bluemoon.resident.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;

public record CanHoRequest(
        @NotBlank(message = "Mã căn hộ không được để trống")
        @Size(max = 20, message = "Mã căn hộ tối đa 20 ký tự")
        String maCanHo,

        @NotBlank(message = "Số căn hộ không được để trống")
        @Size(max = 10, message = "Số căn hộ tối đa 10 ký tự")
        String soCanHo,

        @NotNull(message = "Tầng không được để trống")
        @Min(value = 1, message = "Tầng phải lớn hơn hoặc bằng 1")
        Integer tang,

        @NotNull(message = "Diện tích không được để trống")
        @DecimalMin(value = "1.0", message = "Diện tích phải lớn hơn 0")
        BigDecimal dienTich,

        @NotBlank(message = "Loại căn hộ không được để trống")
        String loaiCanHo, // Kiot thương mại, Tầng đế, Căn hộ tiêu chuẩn, Căn hộ cao cấp, Penthouse

        String trangThai  // TRONG, DANG_O, CHO_THUE
) {}