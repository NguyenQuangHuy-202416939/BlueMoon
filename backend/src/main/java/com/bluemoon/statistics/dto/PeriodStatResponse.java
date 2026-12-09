package com.bluemoon.statistics.dto;

import java.math.BigDecimal;

public record PeriodStatResponse(
        String maDT,
        String tenDotThu,
        String kyThu,
        Integer thang,
        Integer nam,
        String trangThai,
        long soHoPhatHanh,
        long soHoConNo,
        BigDecimal tongPhaiThu,
        BigDecimal tongDaThu,
        BigDecimal tongConNo
) {}
