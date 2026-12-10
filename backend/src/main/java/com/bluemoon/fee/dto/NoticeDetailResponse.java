package com.bluemoon.fee.dto;

import java.math.BigDecimal;
import java.util.List;

public record NoticeDetailResponse(
        NoticeSummaryResponse thongBao,
        List<NoticeLineResponse> cacDong,
        BigDecimal daNopKyNay,
        BigDecimal conNoKyNay,
        BigDecimal tongNoHienTaiHo,
        BigDecimal daTraNoCuSauLap,
        BigDecimal noCuConLaiHienTai,
        List<NoticePaymentItemResponse> lichSuThu
) {}