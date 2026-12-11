package com.bluemoon.payment.dto;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/** Dữ liệu đã dựng sẵn để in phiếu thu. noConLaiSauThu có thể null (phiếu seed cũ). */
public record ReceiptData(
        String maTT, LocalDateTime ngayNop, String hinhThucTT, String ghiChu, String tenNguoiThu,
        String maHGD, String tenHo, String soCanHo, String tenChuHo, String soDienThoaiChuHo,
        List<Line> cacDong, List<Gop> dongGop,
        BigDecimal tongPhi, BigDecimal tongGop, BigDecimal soTien, BigDecimal noConLaiSauThu) {

    public record Line(
            String kyThu,
            String tenKhoan,
            String bienSoXe,
            String chiTiet,
            boolean laThuHo,
            BigDecimal soTien) {

        public Line(String kyThu, String tenKhoan, BigDecimal soTien) {
            this(kyThu, tenKhoan, null, null, false, soTien);
        }
    }

    public record Gop(String tenDotThu, BigDecimal soTien) {}
}