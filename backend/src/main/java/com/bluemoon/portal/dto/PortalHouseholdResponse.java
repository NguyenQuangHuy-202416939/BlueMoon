package com.bluemoon.portal.dto;

import java.time.LocalDate;
import java.util.List;

public record PortalHouseholdResponse(
        PortalOverviewResponse.ApartmentInfo canHo,
        PortalOverviewResponse.HouseholdInfo hoGiaDinh,
        List<MemberItem> thanhVien,
        List<VehicleItem> phuongTien,
        List<TemporaryResidenceItem> tamTruTamVang
) {
    public record MemberItem(
            String maCuDan,
            String hoTen,
            LocalDate ngaySinh,
            String gioiTinh,
            String soCCCD,
            String soDienThoai,
            String email,
            String quanHeVoiChuHo,
            boolean laChuHo,
            LocalDate ngayThamGia
    ) {}

    public record VehicleItem(
            String maPhuongTien,
            String bienSoXe,
            String loaiXe,
            LocalDate ngayDangKy,
            LocalDate ngayBatDauGui,
            LocalDate ngayKetThucGui,
            String trangThai
    ) {}

    public record TemporaryResidenceItem(
            Long maKhaiBao,
            String maCuDan,
            String hoTen,
            String loaiKhaiBao,
            LocalDate ngayBatDau,
            LocalDate ngayKetThuc,
            String diaChiLienQuan,
            String lyDo,
            String trangThai
    ) {}
}
