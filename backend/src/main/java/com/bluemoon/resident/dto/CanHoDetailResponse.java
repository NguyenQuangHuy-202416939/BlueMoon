package com.bluemoon.resident.dto;

import com.bluemoon.resident.entity.CanHo;
import java.math.BigDecimal;
import java.util.List;

public record CanHoDetailResponse(
        String maCanHo,
        String soCanHo,
        Integer tang,
        BigDecimal dienTich,
        String loaiCanHo,
        String trangThai,
        String maHGD,
        String tenHo,
        List<NhanKhauResponse> thanhVien
) {
    public static CanHoDetailResponse from(CanHo c, String maHGD, String tenHo, List<NhanKhauResponse> thanhVien) {
        return new CanHoDetailResponse(
                c.getMaCanHo(),
                c.getSoCanHo(),
                c.getTang(),
                c.getDienTich(),
                c.getLoaiCanHo(),
                c.getTrangThai(),
                maHGD,
                tenHo,
                thanhVien
        );
    }
}