package com.bluemoon.fee.calculator;

import com.bluemoon.resident.dto.HoDangOResponse;
import org.springframework.stereotype.Component;
import java.math.BigDecimal;
import java.math.RoundingMode;

@Component
public class AreaFeeCalculator implements FeeCalculator {

    @Override
    public String cachTinh() { return "THEO_DIEN_TICH"; }

    @Override
    public FeeLine tinh(HoDangOResponse ho, BigDecimal donGia) {
        BigDecimal thanhTien = ho.dienTich().multiply(donGia).setScale(0, RoundingMode.HALF_UP);
        return new FeeLine(ho.dienTich(), donGia, thanhTien);
    }
}