package com.bluemoon.resident.dto;

import com.bluemoon.resident.entity.CanHo;
import java.math.BigDecimal;

public record CanHoResponse(
        String maCanHo,
        String soCanHo,
        Integer tang,
        BigDecimal dienTich,
        String loaiCanHo,
        String trangThai,
        String maHGD,
        String tenChuHo,
        String soDienThoaiChuHo,
        int soNhanKhau
) {
    public static CanHoResponse from(CanHo c, String maHGD, String tenChuHo, String sdtChuHo, int soNhanKhau) {
        return new CanHoResponse(
                c.getMaCanHo(),
                c.getSoCanHo(),
                c.getTang(),
                c.getDienTich(),
                c.getLoaiCanHo(),
                c.getTrangThai(),
                maHGD,
                tenChuHo,
                sdtChuHo,
                soNhanKhau
        );
    }
}