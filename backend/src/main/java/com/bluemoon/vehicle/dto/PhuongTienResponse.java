package com.bluemoon.vehicle.dto;

import com.bluemoon.resident.dto.HoInfoResponse;
import com.bluemoon.vehicle.entity.PhuongTien;

import java.time.LocalDate;

public record PhuongTienResponse(
        String maPhuongTien,
        String bienSoXe,
        String loaiXe,
        LocalDate ngayDangKy,
        LocalDate ngayBatDauGui,
        LocalDate ngayKetThucGui,
        String trangThai,
        String maHGD,
        String tenHo,
        String trangThaiHo,
        String maCanHo,
        String soCanHo,
        Integer tang,
        String tenChuHo,
        String soDienThoaiChuHo
) {
    public static PhuongTienResponse from(PhuongTien pt, HoInfoResponse ho) {
        if (ho == null) {
            return new PhuongTienResponse(
                    pt.getMaPhuongTien(),
                    pt.getBienSoXe(),
                    pt.getLoaiXe(),
                    pt.getNgayDangKy(),
                    pt.getNgayBatDauGui(),
                    pt.getNgayKetThucGui(),
                    pt.getTrangThai(),
                    pt.getMaHGD(),
                    null,
                    null,
                    null,
                    null,
                    null,
                    null,
                    null
            );
        }
        return new PhuongTienResponse(
                pt.getMaPhuongTien(),
                pt.getBienSoXe(),
                pt.getLoaiXe(),
                pt.getNgayDangKy(),
                pt.getNgayBatDauGui(),
                pt.getNgayKetThucGui(),
                pt.getTrangThai(),
                pt.getMaHGD(),
                ho.tenHo(),
                ho.trangThai(),
                ho.maCanHo(),
                ho.soCanHo(),
                ho.tang(),
                ho.tenChuHo(),
                ho.soDienThoaiChuHo()
        );
    }
}
