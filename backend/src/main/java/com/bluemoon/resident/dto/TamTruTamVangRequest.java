package com.bluemoon.resident.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import java.time.LocalDate;

public record TamTruTamVangRequest(
        // Dùng khi khai báo tạm vắng hoặc tạm trú cho cư dân đã có mã
        String maCuDan,

        // Dùng khi khai báo tạm trú cho người mới hoàn toàn chưa có trong bảng NhanKhau
        String hoTen,
        LocalDate ngaySinh,
        String gioiTinh,

        @Pattern(regexp = "^(\\d{12})?$", message = "Số CCCD phải gồm đúng 12 chữ số")
        String soCCCD,

        @Pattern(regexp = "^((0|\\+84)[0-9]{9})?$", message = "Số điện thoại không hợp lệ (bắt đầu bằng 0 hoặc +84, rồi 9 chữ số)")
        String soDienThoai,

        // TAM_TRU hoặc TAM_VANG
        @NotBlank(message = "Loại khai báo không được để trống")
        String loaiKhaiBao,

        @NotNull(message = "Ngày bắt đầu không được để trống")
        LocalDate ngayBatDau,

        @NotNull(message = "Ngày kết thúc không được để trống")
        LocalDate ngayKetThuc,

        @NotBlank(message = "Địa chỉ liên quan không được để trống")
        String diaChiLienQuan,

        @NotBlank(message = "Lý do không được để trống")
        String lyDo,

        // Mã căn hộ liên quan (tùy chọn, dùng khi đăng ký tạm trú để đồng bộ trạng thái căn hộ)
        String maCanHo
) {}