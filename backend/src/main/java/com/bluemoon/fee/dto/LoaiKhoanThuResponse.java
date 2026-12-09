package com.bluemoon.fee.dto;

import com.bluemoon.fee.entity.LoaiKhoanThu;
import java.math.BigDecimal;

public record LoaiKhoanThuResponse(String maLKT, String tenLKT, String loaiThu, String cachTinh,
                                   BigDecimal donGia, String chuKyThu, String moTa, String trangThai) {
    public static LoaiKhoanThuResponse from(LoaiKhoanThu l) {
        return new LoaiKhoanThuResponse(l.getMaLKT(), l.getTenLKT(), l.getLoaiThu(), l.getCachTinh(),
                l.getDonGia(), l.getChuKyThu(), l.getMoTa(), l.getTrangThai());
    }
}