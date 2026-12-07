package com.bluemoon.resident.dto;

import jakarta.validation.constraints.NotBlank;

public record TamTruTamVangStatusRequest(
        @NotBlank(message = "Trạng thái mới không được để trống")
        String trangThai // HIEU_LUC, HET_HAN, DA_HUY
) {}
