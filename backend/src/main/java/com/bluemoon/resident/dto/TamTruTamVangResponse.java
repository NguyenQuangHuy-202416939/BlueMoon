package com.bluemoon.resident.dto;

import com.bluemoon.resident.entity.TamTruTamVang;
import java.time.LocalDate;

public record TamTruTamVangResponse(
        Long maKhaiBao,
        String maCuDan,
        String hoTen,
        String soCCCD,
        String soDienThoai,
        String loaiKhaiBao,
        LocalDate ngayBatDau,
        LocalDate ngayKetThuc,
        String diaChiLienQuan,
        String lyDo,
        String trangThai
) {
    public static TamTruTamVangResponse from(TamTruTamVang t) {
        return new TamTruTamVangResponse(
                t.getMaKhaiBao(),
                t.getNhanKhau().getMaCuDan(),
                t.getNhanKhau().getHoTen(),
                t.getNhanKhau().getSoCCCD(),
                t.getNhanKhau().getSoDienThoai(),
                t.getLoaiKhaiBao(),
                t.getNgayBatDau(),
                t.getNgayKetThuc(),
                t.getDiaChiLienQuan(),
                t.getLyDo(),
                t.tinhTrangThai(LocalDate.now())
        );
    }
}