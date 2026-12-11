package com.bluemoon.account.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateResidentAccountRequest(
        @NotBlank(message = "Mã hộ gia đình không được để trống")
        String maHGD,

        @Size(max = 50, message = "Tên đăng nhập tối đa 50 ký tự")
        @Pattern(regexp = "^$|^[a-zA-Z0-9_.-]{3,50}$",
                message = "Tên đăng nhập từ 3-50 ký tự, chỉ gồm chữ, số, _, ., -")
        String tenDangNhap
) {
}
