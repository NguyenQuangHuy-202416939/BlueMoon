package com.bluemoon.resident.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record TamTruTamVangRequest(
        // Dùng khi khai báo tạm vắng hoặc tạm trú cho cư dân đã có mã
        String maCuDan,

        // Dùng khi khai báo tạm trú cho người mới hoàn toàn chưa có trong bảng NhanKhau
        String hoTen,
        LocalDate ngaySinh,
        String gioiTinh,
        String soCCCD,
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
        String lyDo
) {}