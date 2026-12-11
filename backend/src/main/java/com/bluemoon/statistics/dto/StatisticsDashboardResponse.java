package com.bluemoon.statistics.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record StatisticsDashboardResponse(
        LocalDate tuNgay,
        LocalDate denNgay,
        BigDecimal tongThu,
        BigDecimal tongThuPhiBatBuoc,
        BigDecimal tongDoanhThuBQT,
        BigDecimal tongThuHo,
        BigDecimal tongThuDongGop,
        BigDecimal tongPhaiThu,
        BigDecimal tongPhaiThuBQT,
        BigDecimal tongPhaiThuHo,
        BigDecimal tongNo,
        BigDecimal tongNoBQT,
        BigDecimal tongNoThuHo,
        long soPhieuThu,
        int soHoDangO,
        int soHoConNo,
        List<FeeTypeStatResponse> thuTheoKhoan,
        List<PeriodStatResponse> theoKy,
        List<CampaignStatResponse> theoDotDongGop,
        List<RecentPaymentResponse> phieuThuGanDay
) {}
