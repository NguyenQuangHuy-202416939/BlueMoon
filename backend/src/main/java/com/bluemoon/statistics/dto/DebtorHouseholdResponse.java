package com.bluemoon.statistics.dto;

import java.math.BigDecimal;
import java.time.LocalDate;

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
        LocalDate hanNopCuNhat,
        BigDecimal tongNo
) {}
