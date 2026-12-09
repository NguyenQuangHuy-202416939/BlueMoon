package com.bluemoon.fee.dto;

import java.math.BigDecimal;

/** loai: PHI (dòng phí thật) hoặc NO_KY_TRUOC (dòng hiển thị, lấy từ NoCuTonDong) */
public record NoticeLineResponse(String loai, String moTa, BigDecimal soLuong, BigDecimal donGia,
                                 BigDecimal thanhTien, BigDecimal daThanhToan) {}