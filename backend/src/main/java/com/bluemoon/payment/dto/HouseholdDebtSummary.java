package com.bluemoon.payment.dto;

import java.math.BigDecimal;

public record HouseholdDebtSummary(String maHGD, String tenHo, String maCanHo, String soCanHo,
                                   Integer tang, String tenChuHo, String soDienThoaiChuHo,
                                   BigDecimal tongNo) {
}