package com.bluemoon.resident.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record BienDongRequest(
        @NotBlank(message = "Mã cư dân không được để trống")
        String maCuDan,

        // CHUYEN_DEN, CHUYEN_DI, DOI_CHU_HO
        @NotBlank(message = "Loại biến động không được để trống")
        String loaiBienDong,

        @NotNull(message = "Ngày biến động không được để trống")
        LocalDate ngayBienDong,

        // Bắt buộc khi CHUYEN_DEN hoặc DOI_CHU_HO
        String maCanHo,

        String quanHeVoiChuHo,
        String diaChiTruoc,
        String diaChiSau,

        @NotBlank(message = "Lý do / nội dung biến động không được để trống")
        String noiDung
) {}