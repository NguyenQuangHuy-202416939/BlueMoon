package com.bluemoon.statistics.dto;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

public record DebtorHouseholdResponse(
        String maHGD,
        String tenHo,
        String trangThaiHo,
        String maCanHo,
        String soCanHo,
        int tang,
        String tenChuHo,
        String soDienThoaiChuHo,
        String emailChuHo,
        int soKyNo,
        String cacKyNo,
        int soKhoanConNo,
        String cacKhoanNo,
        List<DebtorFeeBreakdown> chiTietKhoanNo,
        LocalDate hanNopCuNhat,
        BigDecimal tongNo
) {
    public record DebtorFeeBreakdown(
            String maLKT,
            String tenLKT,
            String nhomKhoanThu,
            BigDecimal conNo
    ) {}
}
