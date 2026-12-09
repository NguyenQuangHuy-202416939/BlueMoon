package com.bluemoon.fee.calculator;

import com.bluemoon.resident.dto.HoDangOResponse;
import java.math.BigDecimal;

public interface FeeCalculator {
    /** Giá trị cột CachTinh mà calculator này xử lý */
    String cachTinh();

    FeeLine tinh(HoDangOResponse ho, BigDecimal donGia);

    record FeeLine(BigDecimal soLuong, BigDecimal donGia, BigDecimal thanhTien) {}
}