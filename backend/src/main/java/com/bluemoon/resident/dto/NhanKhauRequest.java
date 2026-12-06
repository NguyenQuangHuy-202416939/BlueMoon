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

        @Size(max = 20, message = "Số CCCD tối đa 20 ký tự")
        String soCCCD,

        @Size(max = 15, message = "Số điện thoại tối đa 15 ký tự")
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