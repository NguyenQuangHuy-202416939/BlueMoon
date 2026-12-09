package com.bluemoon.payment.service;

import com.bluemoon.common.exception.BusinessException;
import com.bluemoon.payment.service.PaymentAllocator.Allocation;
import com.bluemoon.payment.service.PaymentAllocator.DebtLine;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class PaymentAllocatorTest {

    private static BigDecimal bd(String s) { return new BigDecimal(s); }
    private static DebtLine line(long id, String conNo) { return new DebtLine(id, bd(conNo)); }

    @Test
    void thuMotPhan_conNoPhanConLai() {
        // Đề: nợ 1.000.000, nộp 600.000
        List<Allocation> r = PaymentAllocator.allocate(List.of(line(1, "1000000")), bd("600000"));
        assertEquals(1, r.size());
        assertEquals(0, bd("600000").compareTo(r.get(0).soTien()));
    }

    @Test
    void gachTheoThuTuDanhSach_dongTruocDuTienThiDongSauKhongBiDong() {
        List<DebtLine> nos = List.of(line(1, "300000"), line(2, "200000"), line(3, "250000"));
        List<Allocation> r = PaymentAllocator.allocate(nos, bd("400000"));
        assertEquals(2, r.size());
        assertEquals(1L, r.get(0).maKPT());
        assertEquals(0, bd("300000").compareTo(r.get(0).soTien()));
        assertEquals(2L, r.get(1).maKPT());
        assertEquals(0, bd("100000").compareTo(r.get(1).soTien()));
    }

    @Test
    void thuDuTongNo_gachHetTungDong() {
        List<DebtLine> nos = List.of(line(1, "250000"), line(2, "700000"), line(3, "150000"));
        List<Allocation> r = PaymentAllocator.allocate(nos, bd("1100000"));
        assertEquals(3, r.size());
        BigDecimal tong = r.stream().map(Allocation::soTien).reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, bd("1100000").compareTo(tong));
    }

    @Test
    void thuDu_biTuChoi() {
        BusinessException ex = assertThrows(BusinessException.class,
                () -> PaymentAllocator.allocate(List.of(line(1, "500000")), bd("500001")));
        assertTrue(ex.getMessage().contains("500.000"));
    }

    @Test
    void khongConNoMaVanThu_biTuChoi() {
        assertThrows(BusinessException.class,
                () -> PaymentAllocator.allocate(List.of(), bd("1000")));
    }

    @Test
    void soTienAm_hoacNull_biTuChoi() {
        List<DebtLine> nos = List.of(line(1, "100000"));
        assertThrows(BusinessException.class, () -> PaymentAllocator.allocate(nos, bd("-1")));
        assertThrows(BusinessException.class, () -> PaymentAllocator.allocate(nos, null));
    }

    @Test
    void soTienBang0_traDanhSachRong() {
        // Hộ chỉ góp quỹ, không nộp phí
        assertTrue(PaymentAllocator.allocate(List.of(line(1, "100000")), BigDecimal.ZERO).isEmpty());
    }

    @Test
    void boQuaDongKhongConNo() {
        List<DebtLine> nos = List.of(line(1, "0"), line(2, "100000"));
        List<Allocation> r = PaymentAllocator.allocate(nos, bd("100000"));
        assertEquals(1, r.size());
        assertEquals(2L, r.get(0).maKPT());
    }

    @Test
    void tienLe_khongMatDong() {
        List<DebtLine> nos = List.of(line(1, "100000.50"), line(2, "200000.25"));
        List<Allocation> r = PaymentAllocator.allocate(nos, bd("300000.75"));
        BigDecimal tong = r.stream().map(Allocation::soTien).reduce(BigDecimal.ZERO, BigDecimal::add);
        assertEquals(0, bd("300000.75").compareTo(tong));
    }
}