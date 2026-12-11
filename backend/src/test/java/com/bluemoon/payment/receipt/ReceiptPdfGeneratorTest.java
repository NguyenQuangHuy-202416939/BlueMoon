package com.bluemoon.payment.receipt;

import com.bluemoon.payment.dto.ReceiptData;
import org.junit.jupiter.api.Test;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import static org.junit.jupiter.api.Assertions.*;

class ReceiptPdfGeneratorTest {

    private static BigDecimal bd(String s) { return new BigDecimal(s); }

    @Test
    void phieuDayDu_tenTiengVietCoDau_raPdfHopLe() {
        ReceiptData d = new ReceiptData("TT20261209_01", LocalDateTime.of(2026, 12, 9, 10, 30), "TIEN_MAT",
                "Nộp trọn gói", "Trần Thị Lan", "HGD001", "Hộ ông Phạm Tuấn Hiếu", "501",
                "Phạm Tuấn Hiếu", "0912345671",
                List.of(new ReceiptData.Line("10/2026", "Phí dịch vụ chung cư", bd("655000")),
                        new ReceiptData.Line("10/2026", "Phí quản lý vận hành", bd("458500"))),
                List.of(new ReceiptData.Gop("Quà Tết nghĩa tình", bd("100000"))),
                bd("1113500"), bd("100000"), bd("1213500"), bd("0"));

        byte[] pdf = ReceiptPdfGenerator.generate(d);

        assertTrue(pdf.length > 1000);
        assertEquals("%PDF", new String(pdf, 0, 4, StandardCharsets.US_ASCII));
    }

    @Test
    void phieuToiThieu_khongChiTiet_khongSoNo_khongLoi() {
        ReceiptData d = new ReceiptData("TT1", LocalDateTime.now(), "Chuyển khoản", null, "Lan",
                "HGD009", "Hộ X", "999", null, null,
                List.of(), List.of(), BigDecimal.ZERO, BigDecimal.ZERO, bd("1000"), null);

        byte[] pdf = assertDoesNotThrow(() -> ReceiptPdfGenerator.generate(d));
        assertEquals("%PDF", new String(pdf, 0, 4, StandardCharsets.US_ASCII));
    }

    @Test
    void dinhDangTien() {
        assertEquals("1.100.000 đ", ReceiptPdfGenerator.tien(bd("1100000.00")));
    }

    @Test
    void phieuCoPhiXeVaThuHo_hienThiBienSoVaTenDichVu() {
        ReceiptData.Line xeMay = new ReceiptData.Line("12/2026", "Phí gửi xe máy", "29B1-123.45", null, false, bd("70000"));
        ReceiptData.Line dien = new ReceiptData.Line("12/2026", "Tiền điện thu hộ", null, "140 kWh", true, bd("350000"));
        ReceiptData.Line internet = new ReceiptData.Line("12/2026", "Internet", null, null, true, bd("220000"));

        assertEquals("Phí gửi xe máy - BS: 29B1-123.45", ReceiptPdfGenerator.formatLineLabel(xeMay));
        assertEquals("Tiền điện thu hộ - 140 kWh", ReceiptPdfGenerator.formatLineLabel(dien));
        assertEquals("Internet (Thu hộ)", ReceiptPdfGenerator.formatLineLabel(internet));

        ReceiptData d = new ReceiptData("TT20261211_01", LocalDateTime.of(2026, 12, 11, 16, 0), "CHUYEN_KHOAN",
                null, "Trần Thị Lan", "HGD001", "Hộ ông Phạm Tuấn Hiếu", "501",
                "Phạm Tuấn Hiếu", "0912345671",
                List.of(xeMay, dien, internet), List.of(),
                bd("640000"), BigDecimal.ZERO, bd("640000"), BigDecimal.ZERO);

        byte[] pdf = ReceiptPdfGenerator.generate(d);
        assertTrue(pdf.length > 1000);
        assertEquals("%PDF", new String(pdf, 0, 4, StandardCharsets.US_ASCII));
    }
}