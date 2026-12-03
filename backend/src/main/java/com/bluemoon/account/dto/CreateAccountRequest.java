package com.bluemoon.account.dto;

import com.bluemoon.account.entity.VaiTro;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CreateAccountRequest(
        @NotBlank(message = "Vui lòng nhập tên đăng nhập")
        @Size(min = 3, max = 50, message = "Tên đăng nhập phải từ 3 đến 50 ký tự")
        @Pattern(regexp = "^[A-Za-z0-9_.@]+$", message = "Tên đăng nhập chỉ gồm chữ, số, dấu gạch dưới, dấu chấm và @")
        String tenDangNhap,

        @NotBlank(message = "Vui lòng nhập họ tên")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String hoTen,

        @Email(message = "Email không hợp lệ")
        @Size(max = 100, message = "Email tối đa 100 ký tự")
        String email,

        @Pattern(regexp = "^(0|\\+84)[0-9]{9}$", message = "Số điện thoại không hợp lệ (bắt đầu bằng 0 hoặc +84, rồi 9 chữ số)")
        String soDienThoai,

        @NotNull(message = "Vui lòng chọn vai trò")
        VaiTro vaiTro) {
}