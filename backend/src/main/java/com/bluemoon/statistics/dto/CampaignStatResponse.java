package com.bluemoon.statistics.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

public record CampaignStatResponse(
        String maDT,
        String tenDotThu,
        String kyThu,
        String maLKT,
        String tenLKT,
        LocalDate ngayBatDau,
        LocalDate hanNop,
        String trangThai,
        long soLuotDongGop,
        long soHoThamGia,
        BigDecimal tongThu
) {}
