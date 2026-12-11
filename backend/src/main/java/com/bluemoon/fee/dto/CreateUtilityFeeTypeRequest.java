package com.bluemoon.fee.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CreateUtilityFeeTypeRequest(
        @NotBlank(message = "Tên khoản thu hộ không được để trống")
        @Size(max = 100, message = "Tên khoản thu hộ tối đa 100 ký tự")
        String tenLKT,

        @Size(max = 1000, message = "Mô tả tối đa 1000 ký tự")
        String moTa
) {}
