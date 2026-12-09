package com.bluemoon.fee.dto;

import java.math.BigDecimal;

/** loai: PHI (dòng phí thật) hoặc NO_KY_TRUOC (dòng hiển thị, lấy từ NoCuTonDong lúc lập) */
public record NoticeLineResponse(String loai, String moTa, BigDecimal soLuong, String donVi,
                                 BigDecimal donGia, BigDecimal thanhTien, BigDecimal daThanhToan) {}