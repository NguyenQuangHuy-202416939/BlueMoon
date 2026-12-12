package com.bluemoon.portal.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record PortalPaymentsResponse(
        List<PaymentItem> thanhToan,
        List<DonationItem> dongGop
) {
    public record PaymentItem(
            String maTT,
            String dotThu,
            String chiTietDotThu,
            LocalDateTime ngayNop,
            BigDecimal soTien,
            String hinhThucTT,
            String ghiChu,
            BigDecimal noConLaiSauThu,
            String tenNguoiXacNhan,
            int soDongPhi,
            BigDecimal tongPhi,
            BigDecimal tongDongGop
    ) {}

    public record DonationItem(
            Long maDG,
            String maDT,
            String tenDotThu,
            String kyThu,
            BigDecimal soTien,
            String maTT,
            LocalDateTime ngayNop,
            String hinhThucTT
    ) {}
}
