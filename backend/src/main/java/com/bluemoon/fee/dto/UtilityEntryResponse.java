package com.bluemoon.fee.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;

public record UtilityEntryResponse(
        Long maThuHo,
        String maDT,
        String maHGD,
        String soCanHo,
        String tenHo,
        String maLKT,
        String tenLKT,
        BigDecimal soTien,
        String ghiChu,
        LocalDateTime ngayCapNhat,
        boolean daCoThongBao,
        boolean daDuaVaoThongBao,
        BigDecimal soTienTrenThongBao,
        BigDecimal daThanhToanTrenThongBao
) {}
