package com.bluemoon.statistics.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record ParkingStatsResponse(
        LocalDate tuNgay,
        LocalDate denNgay,
        long tongXeDangGui,
        long soXeMayDangGui,
        long soOToDangGui,
        long soXeNgungGui,
        long soHoCoXeDangGui,
        BigDecimal tongPhaiThuGuiXe,
        BigDecimal tongDoanhThuGuiXe,
        BigDecimal tongConNoGuiXe,
        List<MonthlyParkingRevenueResponse> theoThang
) {}
