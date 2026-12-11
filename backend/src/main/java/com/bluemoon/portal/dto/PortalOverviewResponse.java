package com.bluemoon.portal.dto;

import com.bluemoon.payment.dto.OpenCampaignResponse;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record PortalOverviewResponse(
        ApartmentInfo canHo,
        HouseholdInfo hoGiaDinh,
        int soThanhVien,
        int soPhuongTienDangGui,
        BigDecimal tongNoHienTai,
        int soKhoanConNo,
        int soThongBaoChuaDu,
        BigDecimal tongDaThanhToan,
        BigDecimal tongDongGop,
        LocalDate hanNopGanNhat,
        List<OpenCampaignResponse> quyDangMo
) {
    public record ApartmentInfo(
            String maCanHo,
            String soCanHo,
            Integer tang,
            BigDecimal dienTich,
            String loaiCanHo,
            String trangThai
    ) {}

    public record HouseholdInfo(
            String maHGD,
            String tenHo,
            LocalDate ngayLapHo,
            LocalDate ngayRoiDi,
            BigDecimal hanMucNo,
            String trangThai,
            String ghiChu,
            String tenChuHo,
            String soDienThoaiChuHo,
            String emailChuHo
    ) {}
}
