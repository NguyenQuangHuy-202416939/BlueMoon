package com.bluemoon.resident.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record NhanKhauRequest(
        @NotBlank(message = "Họ tên không được để trống")
        @Size(max = 100, message = "Họ tên tối đa 100 ký tự")
        String hoTen,

        @NotNull(message = "Ngày sinh không được để trống")
        @Past(message = "Ngày sinh phải là ngày trong quá khứ")
        LocalDate ngaySinh,

        @NotBlank(message = "Giới tính không được để trống")
        String gioiTinh,

        @Pattern(regexp = "^(\\d{12})?$", message = "Số CCCD phải gồm đúng 12 chữ số")
        String soCCCD,

        @Pattern(regexp = "^((0|\\+84)[0-9]{9})?$", message = "Số điện thoại không hợp lệ (bắt đầu bằng 0 hoặc +84, rồi 9 chữ số)")
        String soDienThoai,

        @Email(message = "Email không đúng định dạng")
        String email,

        // Tùy chọn: nếu điền maCanHo khi thêm mới thì tự động xếp vào căn hộ đó luôn
        String maCanHo,
        String quanHeVoiChuHo,
        Boolean laChuHo,
        LocalDate ngayThamGia,
        String diaChiTruoc,
        String lyDoChuyenDen
) {}