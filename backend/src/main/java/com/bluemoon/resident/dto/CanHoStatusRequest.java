package com.bluemoon.resident.dto;

import jakarta.validation.constraints.NotBlank;

public record CanHoStatusRequest(
        @NotBlank(message = "Trạng thái mới không được để trống")
        String trangThai // DANG_O, TRONG, CHO_THUE, NGUNG_SU_DUNG
) {}