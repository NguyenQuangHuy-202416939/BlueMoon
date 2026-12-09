package com.bluemoon.statistics.dto;

import java.math.BigDecimal;

public record FeeTypeStatResponse(
        String maLKT,
        String tenLKT,
        String loaiThu,
        String trangThai,
        BigDecimal tongPhaiThu,
        BigDecimal tongDaThu,
        BigDecimal tongConNo
) {}
