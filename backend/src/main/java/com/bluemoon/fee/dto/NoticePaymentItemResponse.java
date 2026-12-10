package com.bluemoon.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record NoticePaymentItemResponse(
        String maTT,
        LocalDateTime ngayNop,
        String hinhThucTT,
        BigDecimal soTienGach,
        String kyThuDuocTru,
        String phamVi,
        String ghiChu
) {}
