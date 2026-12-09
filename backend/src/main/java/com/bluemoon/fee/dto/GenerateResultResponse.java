package com.bluemoon.fee.dto;

import java.math.BigDecimal;

public record GenerateResultResponse(String maDT, int soHoTaoMoi, int soHoBoQua,
                                     BigDecimal tongPhatSinh, BigDecimal tongNoCu, BigDecimal tongPhaiThu) {}