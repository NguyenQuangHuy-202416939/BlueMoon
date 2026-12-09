package com.bluemoon.statistics.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record CampaignDonationResponse(
        Long maDG,
        String maDT,
        String tenDotThu,
        String maLKT,
        String tenLKT,
        String maHGD,
        String tenHo,
        String soCanHo,
        String tenChuHo,
        String soDienThoaiChuHo,
        BigDecimal soTien,
        String maTT,
        LocalDateTime ngayNop,
        String hinhThucTT,
        String ghiChu
) {}
