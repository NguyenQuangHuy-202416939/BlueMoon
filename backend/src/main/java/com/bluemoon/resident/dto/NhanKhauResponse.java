package com.bluemoon.resident.dto;

import com.bluemoon.resident.entity.NhanKhau;
import java.time.LocalDate;

public record NhanKhauResponse(
        String maCuDan,
        String hoTen,
        LocalDate ngaySinh,
        String gioiTinh,
        String soCCCD,
        String soDienThoai,
        String email,
        String maCanHo,
        String soCanHo,
        String maHGD,
        String quanHeVoiChuHo,
        Boolean laChuHo,
        LocalDate ngayThamGia
) {
    public static NhanKhauResponse from(NhanKhau nk, String maCanHo, String soCanHo,
                                        String maHGD, String quanHe, Boolean laChuHo, LocalDate ngayThamGia) {
        return new NhanKhauResponse(
                nk.getMaCuDan(),
                nk.getHoTen(),
                nk.getNgaySinh(),
                nk.getGioiTinh(),
                nk.getSoCCCD(),
                nk.getSoDienThoai(),
                nk.getEmail(),
                maCanHo,
                soCanHo,
                maHGD,
                quanHe,
                laChuHo,
                ngayThamGia
        );
    }
}