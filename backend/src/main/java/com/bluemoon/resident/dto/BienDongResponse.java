package com.bluemoon.resident.dto;

import com.bluemoon.resident.entity.BienDongNhanKhau;
import java.time.LocalDate;

public record BienDongResponse(
        Long maBienDong,
        String maCuDan,
        String hoTenCuDan,
        String loaiBienDong,
        LocalDate ngayBienDong,
        String diaChiTruoc,
        String diaChiSau,
        String noiDung,
        String nguoiGhiNhan
) {
    public static BienDongResponse from(BienDongNhanKhau bd) {
        return new BienDongResponse(
                bd.getMaBienDong(),
                bd.getNhanKhau().getMaCuDan(),
                bd.getNhanKhau().getHoTen(),
                bd.getLoaiBienDong(),
                bd.getNgayBienDong(),
                bd.getDiaChiTruoc(),
                bd.getDiaChiSau(),
                bd.getNoiDung(),
                bd.getNguoiGhiNhan().getHoTen()
        );
    }
}