package com.bluemoon.fee.calculator;

import com.bluemoon.resident.dto.HoDangOResponse;
import org.junit.jupiter.api.Test;
import java.math.BigDecimal;
import static org.junit.jupiter.api.Assertions.assertEquals;

class AreaFeeCalculatorTest {

    private final AreaFeeCalculator calc = new AreaFeeCalculator();

    private HoDangOResponse ho(String dienTich) {
        return new HoDangOResponse("HGD1", "Hộ A", "A101", "A101", 1, new BigDecimal(dienTich), null, null);
    }

    @Test
    void viDuCuaDe_100m2() {
        BigDecimal dv = calc.tinh(ho("100"), new BigDecimal("2500")).thanhTien();
        BigDecimal ql = calc.tinh(ho("100"), new BigDecimal("7000")).thanhTien();
        assertEquals(0, new BigDecimal("250000").compareTo(dv));
        assertEquals(0, new BigDecimal("700000").compareTo(ql));
        assertEquals(0, new BigDecimal("950000").compareTo(dv.add(ql)));
    }

    @Test
    void lamTronHalfUp() {
        // 1.01 x 2500.50 = 2525.505 -> 2526
        BigDecimal tt = calc.tinh(ho("1.01"), new BigDecimal("2500.50")).thanhTien();
        assertEquals(0, new BigDecimal("2526").compareTo(tt));
    }
}