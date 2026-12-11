package com.bluemoon.fee.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record UtilityBatchSaveRequest(
        @NotNull(message = "Danh sách khoản thu hộ không được để trống")
        @Valid
        List<UtilityEntryItemRequest> items
) {
    public record UtilityEntryItemRequest(
            @NotBlank(message = "Mã hộ gia đình không được để trống")
            @Size(max = 20, message = "Mã hộ gia đình tối đa 20 ký tự")
            String maHGD,

            @NotBlank(message = "Mã loại khoản thu hộ không được để trống")
            @Size(max = 20, message = "Mã loại khoản thu tối đa 20 ký tự")
            String maLKT,

            @NotNull(message = "Số tiền thu hộ không được để trống")
            @DecimalMin(value = "0", message = "Số tiền thu hộ không được âm")
            @Digits(integer = 12, fraction = 0, message = "Số tiền thu hộ phải là số nguyên đồng")
            BigDecimal soTien,

            @Size(max = 500, message = "Ghi chú tối đa 500 ký tự")
            String ghiChu
    ) {}
}
