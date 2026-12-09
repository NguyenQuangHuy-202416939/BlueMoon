package com.bluemoon.statistics.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record RecentPaymentResponse(
        String maTT,
        String maHGD,
        String tenHo,
        String soCanHo,
        LocalDateTime ngayNop,
        String hinhThucTT,
        BigDecimal soTien,
        String tenNguoiThu,
        String ghiChu
) {}
