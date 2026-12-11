package com.bluemoon.fee.dto;

import java.math.BigDecimal;
import java.util.List;

public record UtilityImportPreviewResponse(
        String maDT,
        int totalRows,
        int validCount,
        int errorCount,
        List<UtilityImportPreviewRow> rows
) {
    public record UtilityImportPreviewRow(
            int rowNumber,
            String maCanInput,
            String loaiDichVuInput,
            String soTienInput,
            String ghiChu,
            String maHGD,
            String maCanHo,
            String soCanHo,
            String tenHo,
            String maLKT,
            String tenLKT,
            BigDecimal soTien,
            boolean valid,
            String errorMessage
    ) {}
}
