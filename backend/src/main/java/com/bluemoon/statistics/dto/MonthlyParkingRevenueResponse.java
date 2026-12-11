package com.bluemoon.statistics.dto;

import java.math.BigDecimal;

public record MonthlyParkingRevenueResponse(
        String maDT,
        String kyThu,
        Integer thang,
        Integer nam,
        long soXeMayTinhPhi,
        long soOToTinhPhi,
        BigDecimal phaiThuXeMay,
        BigDecimal doanhThuXeMay,
        BigDecimal phaiThuOTo,
        BigDecimal doanhThuOTo,
        BigDecimal tongPhaiThu,
        BigDecimal tongDoanhThu,
        BigDecimal tongConNo
) {}
