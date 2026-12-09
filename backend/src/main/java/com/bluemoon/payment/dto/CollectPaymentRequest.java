package com.bluemoon.payment.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.math.BigDecimal;
import java.util.List;

public record CollectPaymentRequest(
        @NotBlank(message = "Thiếu mã hộ") String maHGD,
        @NotNull(message = "Thiếu số tiền phí (nhập 0 nếu chỉ góp quỹ)")
        @PositiveOrZero(message = "Số tiền phí không được âm") BigDecimal soTienPhi,
        @Valid List<DongGopItem> dongGop,
        @NotBlank(message = "Thiếu hình thức thanh toán")
        @Pattern(regexp = "TIEN_MAT|CHUYEN_KHOAN", message = "Hình thức chỉ nhận TIEN_MAT hoặc CHUYEN_KHOAN")
        String hinhThucTT,
        @Size(max = 500, message = "Ghi chú tối đa 500 ký tự") String ghiChu) {
}