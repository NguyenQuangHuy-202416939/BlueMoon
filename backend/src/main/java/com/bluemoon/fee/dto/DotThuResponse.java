package com.bluemoon.fee.dto;

import com.bluemoon.fee.entity.DotThu;
import java.time.LocalDate;

public record DotThuResponse(String maDT, String tenDotThu, String loaiDot, String kyThu,
                             Integer thang, Integer nam, String maLKT,
                             LocalDate ngayBatDau, LocalDate hanNop, String trangThai,
                             boolean coThanhToan) {
    public static DotThuResponse from(DotThu d) {
        return from(d, false);
    }

    public static DotThuResponse from(DotThu d, boolean coThanhToan) {
        return new DotThuResponse(d.getMaDT(), d.getTenDotThu(), d.getLoaiDot(), d.getKyThu(),
                d.getThang(), d.getNam(), d.getMaLKT(), d.getNgayBatDau(), d.getHanNop(),
                d.getTrangThai(), coThanhToan);
    }
}